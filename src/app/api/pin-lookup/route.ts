import { NextRequest, NextResponse } from 'next/server';
import { lookupIndianPin } from '@/lib/indian-pin';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const pin = req.nextUrl.searchParams.get('pin') || '';
  const result = lookupIndianPin(pin);
  if (!result.valid) {
    return NextResponse.json({ valid: false, error: 'Enter a valid 6-digit Indian PIN code' }, { status: 400 });
  }

  const settings = await prisma.paymentShippingSetting.findUnique({ where: { id: 1 } });
  let restrictedPins: string[] = [];
  let serviceablePins: string[] = [];
  try {
    restrictedPins = JSON.parse(settings?.restrictedPinsJson || '[]');
    serviceablePins = JSON.parse(settings?.serviceablePinsJson || '[]');
  } catch {
    // ignore
  }

  const isRestricted = restrictedPins.includes(result.pinCode);
  const inStarterWhitelist = serviceablePins.length === 0 || serviceablePins.includes(result.pinCode) || result.zone === 'LOCAL_MUMBAI' || result.zone === 'METRO';

  return NextResponse.json({
    ...result,
    serviceable: !isRestricted,
    expressMumbaiAvailable: result.zone === 'LOCAL_MUMBAI',
    inVerifiedList: inStarterWhitelist,
    standardShippingFeeInr: settings?.standardShippingFeeInr ?? 79,
    freeShippingThresholdInr: settings?.freeShippingThresholdInr ?? 1999,
    codAvailable: (settings?.codEnabled ?? true) && !isRestricted,
    codFeeInr: settings?.codFeeInr ?? 49,
  });
}
