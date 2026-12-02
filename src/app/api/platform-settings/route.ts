import { NextResponse } from 'next/server';
import {
  getOrCreatePlatformSettings,
  toPublicPlatformSettings,
} from '@/lib/subscription';

/** Public branding/contact for landing + footers (no auth). */
export async function GET() {
  try {
    const settings = await getOrCreatePlatformSettings();
    return NextResponse.json(toPublicPlatformSettings(settings));
  } catch (error) {
    console.error('Error fetching public platform settings:', error);
    return NextResponse.json(toPublicPlatformSettings({}), { status: 200 });
  }
}
