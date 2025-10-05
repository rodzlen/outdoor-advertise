import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const coords = searchParams.get('coords');

  if (!coords) {
    return NextResponse.json({ error: 'Coords parameter is required' }, { status: 400 });
  }

  const CLIENT_ID = process.env.NEXT_PUBLIC_NAVER_MAP_CLIENT_ID;
  const CLIENT_SECRET = process.env.NEXT_PUBLIC_NAVER_MAP_CLIENT_SECRET;

  if (!CLIENT_ID || !CLIENT_SECRET) {
    return NextResponse.json(
      { error: 'Naver Cloud API credentials are not configured' },
      { status: 500 }
    );
  }

  try {
    const response = await fetch(
      `https://maps.apigw.ntruss.com/map-reversegeocode/v2/gc?coords=${coords}&orders=legalcode,admcode&output=json`,
      {
        headers: {
          'x-ncp-apigw-api-key-id': CLIENT_ID,
          'x-ncp-apigw-api-key': CLIENT_SECRET,
        },
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      return NextResponse.json(
        { error: `Reverse Geocoding API error: ${response.status} - ${errorText}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Reverse Geocoding API error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch from Naver Cloud API' },
      { status: 500 }
    );
  }
}
