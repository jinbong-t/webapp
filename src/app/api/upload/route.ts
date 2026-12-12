import { NextResponse } from 'next/server';
import { storage } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return NextResponse.json({ error: 'No file uploaded' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = new Uint8Array(bytes);

    const ext = file.name.includes('.') ? file.name.slice(file.name.lastIndexOf('.')) : '';
    const safeExt = ext.replace(/[^a-zA-Z0-9.]/g, '');
    const fileName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${safeExt}`;
    const storageRef = ref(storage, `uploads/${fileName}`);
    
    await uploadBytes(storageRef, buffer, {
      contentType: file.type || 'application/octet-stream',
    });
    const downloadURL = await getDownloadURL(storageRef);

    return NextResponse.json({ url: downloadURL, name: file.name, type: file.type, size: file.size }, { status: 201 });
  } catch (error) {
    console.error('Firebase Storage Error:', error);
    return NextResponse.json({ error: 'Upload to Firebase failed' }, { status: 500 });
  }
}
