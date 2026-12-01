export function lookupIndianPin(input: string) {
  const pinCode = input.trim();
  const valid = /^[1-9][0-9]{5}$/.test(pinCode);
  const zone = valid && /^400\d{3}$/.test(pinCode) ? 'LOCAL_MUMBAI' : 'STANDARD';
  return { valid, pinCode, zone: zone as 'LOCAL_MUMBAI' | 'METRO' | 'STANDARD', city: '', district: '', stateUt: '', country: 'India', estimatedDays: zone === 'LOCAL_MUMBAI' ? '1-2 days' : '3-7 days' };
}
