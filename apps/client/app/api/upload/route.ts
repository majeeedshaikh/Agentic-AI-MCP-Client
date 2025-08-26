import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Create new FormData for backend
    const backendFormData = new FormData();
    backendFormData.append('file', file);

               // Get auth token from cookies or headers
           const token = request.cookies.get('token')?.value ||
                         request.headers.get('authorization')?.replace('Bearer ', '') ||
                         request.headers.get('x-auth-token');

    if (!token) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    // Forward to backend
    const backendUrl = process.env.NEXT_PUBLIC_API || 'http://localhost:7070';
    const response = await fetch(`${backendUrl}/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: backendFormData,
    });

    if (!response.ok) {
      const error = await response.text();
      return NextResponse.json({ error: 'Upload failed' }, { status: response.status });
    }

    const result = await response.json();
    return NextResponse.json(result);
  } catch (error) {
    console.error('Upload API error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
