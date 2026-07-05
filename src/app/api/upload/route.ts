import { NextRequest, NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';

// Configure cloudinary using the CLOUDINARY_URL environment variable if present.
// Cloudinary library automatically parses CLOUDINARY_URL, but we make sure secure is true.
if (process.env.CLOUDINARY_URL && !process.env.CLOUDINARY_URL.includes('<your_api_key>')) {
  cloudinary.config({
    secure: true
  });
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided in form data.' }, { status: 400 });
    }

    // Check if Cloudinary is configured (either directly or via the environment variable)
    const isCloudinaryConfigured = 
      process.env.CLOUDINARY_URL && 
      !process.env.CLOUDINARY_URL.includes('<your_api_key>') &&
      !process.env.CLOUDINARY_URL.includes('YOUR_API_KEY');

    if (!isCloudinaryConfigured) {
      console.warn('Cloudinary URL is not configured or contains placeholder values. Falling back to mock uploader.');
      return NextResponse.json({ 
        error: 'Cloudinary not configured', 
        isMock: true 
      }, { status: 503 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Upload using upload_stream
    const result = await new Promise<any>((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        { folder: 'qrfix_payments' },
        (error, uploadResult) => {
          if (error) {
            console.error('Cloudinary upload_stream error:', error);
            reject(error);
          } else {
            resolve(uploadResult);
          }
        }
      ).end(buffer);
    });

    return NextResponse.json({ url: result.secure_url });
  } catch (err: any) {
    console.error('Error uploading file to Cloudinary:', err);
    return NextResponse.json({ error: err.message || 'File upload failed' }, { status: 500 });
  }
}
