import { Injectable, NotFoundException, BadRequestException, ConflictException } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { Model, Types } from "mongoose";
import { Product, ProductDocument } from "./product.schema";
import { CreateProductDto } from "./dto/create-product.dto";
import { UpdateProductDto } from "./dto/update-product.dto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import * as path from "path";
import { v4 as uuid } from "uuid";

@Injectable()
export class ProductsService {
  constructor(@InjectModel(Product.name) private productModel: Model<ProductDocument>) {}

  private serialize(doc: ProductDocument) {
    const obj = doc.toObject();
    return { ...obj, id: doc._id.toString(), _id: undefined };
  }

  private getR2Client(): S3Client | null {
    const accountId = process.env.R2_ACCOUNT_ID;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
    if (!accountId || !accessKeyId || !secretAccessKey) return null;
    return new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: { accessKeyId, secretAccessKey },
    });
  }

  async create(dto: CreateProductDto) {
    try {
      const doc = await this.productModel.create(dto);
      return this.serialize(doc as any);
    } catch (err) {
      if (err?.code === 11000) {
        throw new ConflictException("A product with this slug already exists.");
      }
      throw err;
    }
  }

  async findAll(category?: string, opts?: { limit?: number; skip?: number }) {
    const filter = category ? { category } : {};
    const q = this.productModel.find(filter).sort({ createdAt: -1 });
    if (typeof opts?.limit === "number") q.limit(opts.limit);
    if (typeof opts?.skip === "number") q.skip(opts.skip);
    const [docs, total] = await Promise.all([
      q.exec(),
      this.productModel.countDocuments(filter).exec(),
    ]);
    return { data: docs.map((d) => this.serialize(d)), total };
  }

  async findBySlug(slug: string) {
    const product = await this.productModel.findOne({ slug }).exec();
    if (!product) throw new NotFoundException("Product not found");
    return this.serialize(product);
  }

  private isValidObjectId(id: string): boolean {
    return Types.ObjectId.isValid(id);
  }

  async findOne(id: string) {
    if (!this.isValidObjectId(id)) throw new NotFoundException("Product not found");
    const product = await this.productModel.findById(id).exec();
    if (!product) throw new NotFoundException("Product not found");
    return this.serialize(product);
  }

  async update(id: string, dto: UpdateProductDto) {
    if (!this.isValidObjectId(id)) throw new NotFoundException("Product not found");

    const product = await this.productModel.findById(id).exec();
    if (!product) throw new NotFoundException("Product not found");

    // Apply updates from DTO using .set() for proper Mongoose change tracking
    product.set(dto);

    try {
      const updated = await product.save();
      return this.serialize(updated);
    } catch (err) {
      if (err.name === "ValidationError") {
        throw new BadRequestException(err.message);
      }
      if (err?.code === 11000) {
        throw new ConflictException("A product with this slug already exists.");
      }
      throw err;
    }
  }

  async remove(id: string) {
    if (!this.isValidObjectId(id)) throw new NotFoundException("Product not found");
    const result = await this.productModel.findByIdAndDelete(id).exec();
    if (!result) throw new NotFoundException("Product not found");
    return { success: true };
  }

  async decrementStock(id: string, quantity: number) {
    if (!this.isValidObjectId(id)) return;
    await this.productModel.findByIdAndUpdate(id, { $inc: { stock: -quantity } }).exec();
  }

  async uploadImages(files: Express.Multer.File[]): Promise<{ urls: string[] }> {
    if (!files || files.length === 0) throw new BadRequestException("No files provided");

    const bucket = process.env.R2_BUCKET;
    const publicBase = (process.env.R2_PUBLIC_URL || "").replace(/\/$/, "");

    const s3 = this.getR2Client();
    if (!s3) {
      throw new BadRequestException(
        "R2 credentials missing. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, and R2_PUBLIC_URL in .env to enable image uploads.",
      );
    }
    if (!bucket) {
      throw new BadRequestException("R2_BUCKET not configured in .env");
    }
    if (!publicBase) {
      throw new BadRequestException("R2_PUBLIC_URL not configured in .env (e.g. https://pub-xxxxx.r2.dev)");
    }

    const urls: string[] = [];
    for (const file of files) {
      if (!file.mimetype.startsWith("image/")) continue;
      const ext = path.extname(file.originalname) || ".png";
      const key = `products/${Date.now()}-${uuid().slice(0, 8)}${ext}`;
      await (s3 as any).send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: file.buffer,
          ContentType: file.mimetype,
          CacheControl: "public, max-age=31536000",
        }),
      );
      urls.push(`${publicBase}/${key}`);
    }

    return { urls };
  }
}
