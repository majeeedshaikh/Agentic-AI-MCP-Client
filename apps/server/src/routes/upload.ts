import { FastifyInstance } from 'fastify';
import { v2 as cloudinary } from 'cloudinary';
import { Readable } from 'stream';

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

export default async function uploadRoutes(fastify: FastifyInstance) {
  // Register multipart plugin
  await fastify.register(import('@fastify/multipart'), {
    limits: {
      fileSize: 10 * 1024 * 1024, // 10MB limit
    }
  });

  // Upload endpoint
  fastify.post('/upload', async (request, reply) => {
    try {
      const data = await request.file();
      
      if (!data) {
        return reply.status(400).send({ error: 'No file uploaded' });
      }

      // Get file buffer
      const buffer = await data.toBuffer();
      const stream = Readable.from(buffer);

      // Upload to Cloudinary
      const result = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            resource_type: 'auto',
            folder: 'mcp-uploads',
            public_id: `${Date.now()}-${data.filename}`,
          },
          (error, result) => {
            if (error) {
              reject(error);
            } else {
              resolve(result);
            }
          }
        );

        stream.pipe(uploadStream);
      });

      return {
        success: true,
        url: (result as any).secure_url,
        public_id: (result as any).public_id,
        format: (result as any).format,
        resource_type: (result as any).resource_type,
        bytes: (result as any).bytes,
        original_name: data.filename,
      };
    } catch (error) {
      console.error('Upload error:', error);
      return reply.status(500).send({ error: 'Upload failed' });
    }
  });

  // Get upload signature for client-side uploads (optional)
  fastify.get('/upload/signature', async (request, reply) => {
    try {
      const timestamp = Math.round(new Date().getTime() / 1000);
      const signature = cloudinary.utils.api_sign_request(
        {
          timestamp,
          folder: 'mcp-uploads',
        },
        process.env.CLOUDINARY_API_SECRET!
      );

      return {
        timestamp,
        signature,
        api_key: process.env.CLOUDINARY_API_KEY,
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      };
    } catch (error) {
      console.error('Signature error:', error);
      return reply.status(500).send({ error: 'Failed to generate signature' });
    }
  });
}