'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, ArrowRight, ArrowLeft, MapPin } from 'lucide-react';
import { useStorefront } from '@/components/StorefrontProvider';

interface RegFieldDTO {
  id: string;
  key: string;
  label: string;
  fieldType: string;
  step: number;
  requirement: string;
  optionsJson: string | null;
  placeholder: string | null;
  isCore: boolean;
}

export default function RegisterPage() {
  const router = useRouter();
  const { notify, refreshUser, refreshCart } = useStorefront();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [dynamicFields, setDynamicFields] = useState<RegFieldDTO[]>([]);

  // Step 1
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [dob, setDob] = useState('');
  const [gender, setGender] = useState('');
  const [preferredLang, setPreferredLang] = useState('English');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);

  // Step 2
  const [skipAddress, setSkipAddress] = useState(false);
  const [recipientName, setRecipientName] = useState('');
  const [deliveryContact, setDeliveryContact] = useState('');
  const [flatHouse, setFlatHouse] = useState('');
  const [buildingSociety, setBuildingSociety] = useState('');
  const [floor, setFloor] = useState('');
  const [streetRoad, setStreetRoad] = useState('');
  const [locality, setLocality] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [stateUt, setStateUt] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [addressType, setAddressType] = useState<'HOME' | 'WORK' | 'OTHER'>('HOME');
  const [deliveryInstructions, setDeliveryInstructions] = useState('');

  // Step 3
  const [preferredCollection, setPreferredCollection] = useState('');
  const [activity, setActivity] = useState('');
  const [experience, setExperience] = useState('');
  const [topSize, setTopSize] = useState('');
  const [bottomSize, setBottomSize] = useState('');
  const [sportsBraSize, setSportsBraSize] = useState('');
  const [fitPreference, setFitPreference] = useState('');
  const [goals, setGoals] = useState('');
  const [heightCm, setHeightCm] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [discoverySource, setDiscoverySource] = useState('');
  const [emailMarketing, setEmailMarketing] = useState(false);
  const [smsMarketing, setSmsMarketing] = useState(false);
  const [whatsappMarketing, setWhatsappMarketing] = useState(false);
  const [customValues, setCustomValues] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch('/api/registration-fields')
      .then((r) => r.json())
      .then((d) => setDynamicFields(d.fields || []))
      .catch(() => {});
  }, []);

  const handlePinLookup = async (val: string) => {
    setPinCode(val);
    if (/^[1-9][0-9]{5}$/.test(val)) {
      const res = await fetch(`/api/pin-lookup?pin=${val}`);
      if (res.ok) {
        const d = await res.json();
        if (d.valid) {
          setCity(d.city || '');
          setDistrict(d.district || '');
          setStateUt(d.stateUt || '');
        }
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (step < 3) {
      if (step === 1) {
        if (!fullName || !email || !mobile || password.length < 8) {
          notify('Complete all required personal details (password min 8 chars).', 'error');
          return;
        }
        if (password !== confirmPassword) {
          notify('Password and confirmation do not match.', 'error');
          return;
        }
        if (!termsAccepted || !privacyAccepted) {
          notify('Please accept Terms & Privacy Policy.', 'error');
          return;
        }
        if (!recipientName) setRecipientName(fullName);
        if (!deliveryContact) setDeliveryContact(mobile);
      }
      setStep(step + 1);
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          mobile,
          password,
          confirmPassword,
          dob,
          gender,
          preferredLang,
          termsAccepted,
          privacyAccepted,
          skipAddress: skipAddress || !pinCode,
          address:
            !skipAddress && pinCode
              ? {
                  recipientName: recipientName || fullName,
                  deliveryContact: deliveryContact || mobile,
                  flatHouse,
                  buildingSociety,
                  floor,
                  streetRoad,
                  locality,
                  landmark,
                  city,
                  district,
                  stateUt,
                  pinCode,
                  addressType,
                  deliveryInstructions,
                }
              : undefined,
          preferences: {
            preferredCollection,
            activity,
            experience,
            topSize,
            bottomSize,
            sportsBraSize,
            fitPreference,
            goals,
            heightCm: heightCm ? Number(heightCm) : undefined,
            weightKg: weightKg ? Number(weightKg) : undefined,
            referralCode,
            discoverySource,
          },
          consents: { emailMarketing, smsMarketing, whatsappMarketing },
          customFields: customValues,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || 'Registration failed', 'error');
        setSubmitting(false);
        return;
      }
      await refreshUser();
      await refreshCart();
      notify(
        data.testVerificationOtp
          ? `Account created! Test mobile verification OTP: ${data.testVerificationOtp}`
          : 'Welcome to LOCKOFF!',
        'success'
      );
      router.push('/account');
    } catch {
      notify('Network error during registration', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const extraFields = dynamicFields.filter((f) => !f.isCore && ![
    'dob', 'gender', 'preferredLang', 'preferredCollection', 'activity', 'experience', 'goals', 'discoverySource',
  ].includes(f.key));

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-[#FF5100]">Join LOCKOFF</p>
        <h1 className="font-display text-4xl uppercase mt-1">Create Your Athlete Account</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Already registered?{' '}
          <Link href="/login" className="text-[#B6FF00] underline">
            Sign in here
          </Link>
        </p>
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-3 gap-2 mb-8">
        {[
          { n: 1, title: 'Personal Details' },
          { n: 2, title: 'Delivery Address' },
          { n: 3, title: 'Fit & Preferences' },
        ].map((s) => (
          <div
            key={s.n}
            className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
              step === s.n
                ? 'border-[#FF5100] bg-[#FF5100]/15 text-white font-bold'
                : step > s.n
                  ? 'border-[#B6FF00]/50 bg-[#B6FF00]/10 text-[#B6FF00]'
                  : 'border-white/10 bg-[#121212] text-zinc-500'
            }`}
          >
            <span className="w-5 h-5 rounded-full border border-current flex items-center justify-center text-[10px]">
              {step > s.n ? <Check className="w-3 h-3" /> : s.n}
            </span>
            <span className="truncate">{s.title}</span>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="rounded-2xl bg-[#121212] border border-white/15 p-6 sm:p-8 space-y-5">
        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Unique Email *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Primary Mobile (+91) *</label>
                <input
                  type="tel"
                  required
                  placeholder="9820001001"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Gender (Optional)</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white"
                >
                  <option value="">Select...</option>
                  <option value="Men">Men</option>
                  <option value="Women">Women</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Password (min 8 chars) *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Confirm Password *</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Date of Birth (Optional)</label>
                <input
                  type="date"
                  value={dob}
                  onChange={(e) => setDob(e.target.value)}
                  className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-300 mb-1">Preferred Language</label>
                <select
                  value={preferredLang}
                  onChange={(e) => setPreferredLang(e.target.value)}
                  className="w-full rounded-md bg-black border border-white/20 px-3 py-2.5 text-sm text-white"
                >
                  <option value="English">English</option>
                  <option value="Hindi">Hindi</option>
                  <option value="Marathi">Marathi</option>
                </select>
              </div>
            </div>

            <div className="space-y-2 pt-3 border-t border-white/10 text-xs text-zinc-300">
              <label className="flex items-start gap-2 cursor-pointer">
                <input type="checkbox" checked={termsAccepted} onChange={(e) => setTermsAccepted(e.target.checked)} className="mt-0.5 accent-[#FF5100]" />
                <span>I accept the LOCKOFF <Link href="/policies/terms-and-conditions" className="underline text-white">Terms & Conditions</Link> *</span>
              </label>
              <label className="flex items-start gap-2 cursor-pointer">
                <input type="checkbox" checked={privacyAccepted} onChange={(e) => setPrivacyAccepted(e.target.checked)} className="mt-0.5 accent-[#FF5100]" />
                <span>I acknowledge the <Link href="/policies/privacy-policy" className="underline text-white">Privacy Policy</Link> *</span>
              </label>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#1A1A1A] border border-white/10">
              <div className="text-xs text-zinc-300">
                Add your Indian delivery address now, or skip and enter it at checkout.
              </div>
              <label className="flex items-center gap-2 text-xs font-bold text-[#B6FF00] cursor-pointer shrink-0">
                <input type="checkbox" checked={skipAddress} onChange={(e) => setSkipAddress(e.target.checked)} className="accent-[#B6FF00]" />
                Skip for now
              </label>
            </div>

            {!skipAddress && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-300 mb-1">6-Digit Indian PIN *</label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-[#FF5100] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      maxLength={6}
                      placeholder="400053"
                      value={pinCode}
                      onChange={(e) => handlePinLookup(e.target.value)}
                      className="w-full rounded-md bg-black border border-white/20 pl-8 pr-3 py-2 text-sm text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-zinc-300 mb-1">Address Type</label>
                  <select
                    value={addressType}
                    onChange={(e) => setAddressType(e.target.value as 'HOME' | 'WORK' | 'OTHER')}
                    className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white"
                  >
                    <option value="HOME">Home</option>
                    <option value="WORK">Work</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-300 mb-1">Recipient Name</label>
                  <input type="text" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-xs text-zinc-300 mb-1">Delivery Contact</label>
                  <input type="text" value={deliveryContact} onChange={(e) => setDeliveryContact(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-xs text-zinc-300 mb-1">Flat / House No.</label>
                  <input type="text" value={flatHouse} onChange={(e) => setFlatHouse(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-xs text-zinc-300 mb-1">Building / Society & Floor</label>
                  <input type="text" value={buildingSociety} onChange={(e) => setBuildingSociety(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-xs text-zinc-300 mb-1">Street / Road</label>
                  <input type="text" value={streetRoad} onChange={(e) => setStreetRoad(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-xs text-zinc-300 mb-1">Locality / Landmark</label>
                  <input type="text" value={locality} onChange={(e) => setLocality(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-xs text-zinc-300 mb-1">City (Auto-suggested)</label>
                  <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white" />
                </div>
                <div>
                  <label className="block text-xs text-zinc-300 mb-1">State / UT</label>
                  <input type="text" value={stateUt} onChange={(e) => setStateUt(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white" />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs text-zinc-300 mb-1">Delivery Instructions (Optional)</label>
                  <input type="text" value={deliveryInstructions} onChange={(e) => setDeliveryInstructions(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white" />
                </div>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-zinc-300 mb-1">Preferred Collection</label>
                <select value={preferredCollection} onChange={(e) => setPreferredCollection(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white">
                  <option value="">Select...</option>
                  <option value="Entry Ramp (₹799–₹1,999)">Entry Ramp (₹799–₹1,999)</option>
                  <option value="Upgrade (₹2,499–₹5,999)">Upgrade (₹2,499–₹5,999)</option>
                  <option value="Both">Both</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-300 mb-1">Primary Activity</label>
                <select value={activity} onChange={(e) => setActivity(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white">
                  <option value="">Select...</option>
                  <option value="Gym">Gym</option>
                  <option value="Running">Running</option>
                  <option value="Yoga">Yoga</option>
                  <option value="Functional Training">Functional Training</option>
                  <option value="Everyday">Everyday Wear</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-300 mb-1">Top Size</label>
                <select value={topSize} onChange={(e) => setTopSize(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white">
                  <option value="">Select...</option>
                  {['XS', 'S', 'M', 'L', 'XL', 'XXL'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-300 mb-1">Bottom / Leggings Size</label>
                <select value={bottomSize} onChange={(e) => setBottomSize(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white">
                  <option value="">Select...</option>
                  {['XS', 'S', 'M', 'L', 'XL'].map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-zinc-300 mb-1">Height (cm) — for Fit Finder</label>
                <input type="number" placeholder="172" value={heightCm} onChange={(e) => setHeightCm(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-zinc-300 mb-1">Weight (kg) — for Fit Finder</label>
                <input type="number" placeholder="70" value={weightKg} onChange={(e) => setWeightKg(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs text-zinc-300 mb-1">Referral Code (Optional)</label>
                <input type="text" placeholder="LOCKAARAV10" value={referralCode} onChange={(e) => setReferralCode(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white uppercase" />
              </div>
              <div>
                <label className="block text-xs text-zinc-300 mb-1">Discovery Source</label>
                <select value={discoverySource} onChange={(e) => setDiscoverySource(e.target.value)} className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white">
                  <option value="">Select...</option>
                  <option value="Instagram / Reels">Instagram / Reels</option>
                  <option value="Mumbai Run Club / Gym">Mumbai Run Club / Gym</option>
                  <option value="Friend / Referral">Friend / Referral</option>
                  <option value="College Event">College Event</option>
                </select>
              </div>
            </div>

            {extraFields.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                {extraFields.map((df) => (
                  <div key={df.id}>
                    <label className="block text-xs text-zinc-300 mb-1">
                      {df.label} {df.requirement === 'REQUIRED' ? '*' : ''}
                    </label>
                    <input
                      type={df.fieldType === 'DATE' ? 'date' : 'text'}
                      required={df.requirement === 'REQUIRED'}
                      placeholder={df.placeholder || ''}
                      value={customValues[df.key] || ''}
                      onChange={(e) => setCustomValues({ ...customValues, [df.key]: e.target.value })}
                      className="w-full rounded-md bg-black border border-white/20 px-3 py-2 text-sm text-white"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 pt-3 border-t border-white/10 text-xs text-zinc-300">
              <p className="font-bold uppercase tracking-wider text-zinc-400">Marketing Opt-Ins (Separate & Optional)</p>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={emailMarketing} onChange={(e) => setEmailMarketing(e.target.checked)} className="accent-[#FF5100]" />
                <span>Email drops & welcome offers (Consent v1.0)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={smsMarketing} onChange={(e) => setSmsMarketing(e.target.checked)} className="accent-[#FF5100]" />
                <span>SMS launch & restock alerts (Consent v1.0)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={whatsappMarketing} onChange={(e) => setWhatsappMarketing(e.target.checked)} className="accent-[#FF5100]" />
                <span>WhatsApp order & community updates (Consent v1.0)</span>
              </label>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-white/10">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="px-4 py-2.5 rounded-md border border-white/20 text-xs font-bold uppercase text-white flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back
            </button>
          ) : (
            <div />
          )}

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 rounded-md bg-[#FF5100] text-black text-xs font-extrabold uppercase tracking-wider flex items-center gap-2 disabled:opacity-50"
          >
            {step < 3 ? (
              <>
                Next Step <ArrowRight className="w-4 h-4" />
              </>
            ) : submitting ? (
              'Creating Account...'
            ) : (
              'Complete Registration'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
