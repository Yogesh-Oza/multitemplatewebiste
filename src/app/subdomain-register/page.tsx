'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { signIn } from 'next-auth/react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  CheckCircle,
  Globe,
  Mail,
  User,
  MapPin,
  Lock,
  Camera,
  X,
  Eye,
  EyeOff,
  Download,
} from 'lucide-react';
import { toast } from 'sonner';
import { useVillageData } from '@/hooks/useVillageData';
import { InfiniteSelect } from '@/components/ui/infinite-select';

const DEFAULT_ADMIN_PASSWORD = 'admin123';

function downloadCredentialsScreenshot(data: {
  subdomain: string;
  adminUrl: string;
  username: string;
  password: string;
  villageName?: string;
}) {
  const width = 900;
  const height = 620;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas not supported');

  // Background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#f0f9ff');
  bg.addColorStop(1, '#ecfdf5');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Card
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, 48, 48, width - 96, height - 96, 24);
  ctx.fill();
  ctx.strokeStyle = '#fde68a';
  ctx.lineWidth = 3;
  roundRect(ctx, 48, 48, width - 96, height - 96, 24);
  ctx.stroke();

  // Title
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 36px Arial, sans-serif';
  ctx.fillText('MahaGP - लॉगिन तपशील', 90, 130);

  ctx.fillStyle = '#0369a1';
  ctx.font = '24px Arial, sans-serif';
  ctx.fillText(`${data.subdomain}.mahagp.in`, 90, 175);

  if (data.villageName) {
    ctx.fillStyle = '#475569';
    ctx.font = '20px Arial, sans-serif';
    ctx.fillText(`गाव: ${data.villageName}`, 90, 215);
  }

  const rows = [
    ['व्यवस्थापक URL', data.adminUrl],
    ['वापरकर्ता नाव', data.username],
    ['पासवर्ड', data.password],
  ];

  let y = 270;
  rows.forEach(([label, value]) => {
    ctx.fillStyle = '#64748b';
    ctx.font = '18px Arial, sans-serif';
    ctx.fillText(label, 90, y);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 26px Consolas, monospace';
    ctx.fillText(value, 90, y + 36);
    y += 90;
  });

  ctx.fillStyle = '#b45309';
  ctx.font = '18px Arial, sans-serif';
  ctx.fillText('कृपया हा स्क्रीनशॉट सुरक्षित ठेवा.', 90, height - 90);

  const link = document.createElement('a');
  link.download = `${data.subdomain}-mahagp-credentials.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

type WizardStep = 'location' | 'details' | 'password' | 'success';

interface SubdomainFormData {
  subdomain: string;
  villageName: string;
  villageNameEn: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  description: string;
  districtId: string;
  districtName: string;
  subDistrictId: string;
  subDistrictName: string;
  villageId: string;
  villageNameLocal: string;
  password: string;
}

const STEP_LABELS: Record<Exclude<WizardStep, 'success'>, string> = {
  location: 'स्थान व सबडोमेन',
  details: 'गाव व संपर्क',
  password: 'पासवर्ड',
};

export default function SubdomainRegisterPage() {
  const router = useRouter();
  const [step, setStep] = useState<WizardStep>('location');
  const [mode, setMode] = useState<'create' | 'update'>('create');
  // Refs so delayed availability checks always see the latest mode/subdomain
  const modeRef = useRef(mode);
  modeRef.current = mode;
  // True while an update (OTP/bypass) flow is in progress — blocks the live
  // availability check, which would otherwise regenerate the update token
  const updateFlowActiveRef = useRef(false);
  const [updateToken, setUpdateToken] = useState('');
  const [maskedEmail, setMaskedEmail] = useState('');
  const [existsOnStep1, setExistsOnStep1] = useState(false);
  const [otpRequired, setOtpRequired] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCheckingStep, setIsCheckingStep] = useState(false);
  const [isOpeningAccount, setIsOpeningAccount] = useState(false);
  const [isDownloadingScreenshot, setIsDownloadingScreenshot] = useState(false);
  const [showContentChoiceModal, setShowContentChoiceModal] = useState(false);
  const [isApplyingContentChoice, setIsApplyingContentChoice] = useState(false);
  const [showPassword, setShowPassword] = useState(true);
  const [submissionData, setSubmissionData] = useState<{
    subdomain?: string;
    adminUrl?: string;
    credentials?: { username: string; password: string };
    emailSent?: boolean;
    message?: string;
    mode?: 'create' | 'update';
    hasWebsiteContent?: boolean;
  } | null>(null);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [isCheckingAvailability, setIsCheckingAvailability] = useState<Record<string, boolean>>({});
  const [villageSearchTerm, setVillageSearchTerm] = useState('');
  const [subDistrictSearchTerm, setSubDistrictSearchTerm] = useState('');
  const [districtSearchTerm, setDistrictSearchTerm] = useState('');
  const [selectedVillageOption, setSelectedVillageOption] = useState<{
    name: string;
    nameMarathi: string;
  } | null>(null);
  const [domainSuggestions, setDomainSuggestions] = useState<{
    taken: Array<{ subdomain: string; villageName: string }>;
  } | null>(null);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  const [formData, setFormData] = useState<SubdomainFormData>({
    subdomain: '',
    villageName: '',
    villageNameEn: '',
    contactPerson: '',
    email: '',
    phone: '',
    address: '',
    description: '',
    districtId: '',
    districtName: '',
    subDistrictId: '',
    subDistrictName: '',
    villageId: '',
    villageNameLocal: '',
    password: DEFAULT_ADMIN_PASSWORD,
  });
  const subdomainRef = useRef(formData.subdomain);
  subdomainRef.current = formData.subdomain;

  const {
    districts,
    subDistricts,
    villages,
    loading: villageLoading,
    pagination,
    fetchDistricts,
    fetchSubDistricts,
    fetchVillages,
    clearDistricts,
    clearSubDistricts,
    clearVillages,
  } = useVillageData();

  const progressSteps = useMemo(
    () => (['location', 'details', 'password'] as const),
    []
  );

  const validateSubdomain = (subdomain: string) => {
    const regex = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;
    return regex.test(subdomain) && subdomain.length >= 3 && subdomain.length <= 20;
  };

  const validateEmail = (email: string) => {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email);
  };

  const validatePhone = (phone: string) => {
    const cleanPhone = phone.replace(/\D/g, '');
    const indianMobileRegex = /^[6-9]\d{9}$/;
    const withCountryCode = cleanPhone.startsWith('91') && indianMobileRegex.test(cleanPhone.slice(2));
    return indianMobileRegex.test(cleanPhone) || withCountryCode;
  };

  const validateDomain = (subdomain: string) => {
    const reservedWords = [
      'www',
      'admin',
      'api',
      'mail',
      'ftp',
      'blog',
      'shop',
      'app',
      'test',
      'dev',
      'staging',
      'production',
    ];
    if (reservedWords.includes(subdomain.toLowerCase())) {
      return { valid: false, message: 'हे सबडोमेन आरक्षित आहे आणि वापरले जाऊ शकत नाही' };
    }
    if (!validateSubdomain(subdomain)) {
      return {
        valid: false,
        message: 'अवैध सबडोमेन स्वरूप. फक्त लोअरकेस अक्षरे, संख्या आणि हायफन वापरा (3-20 अक्षरे)',
      };
    }
    return { valid: true, message: '' };
  };

  const checkAvailability = async (field: string, value: string) => {
    if (!value || value.length < 3) return;
    if (field === 'subdomain') return; // handled via check API / exists CTA

    setIsCheckingAvailability((prev) => ({ ...prev, [field]: true }));
    try {
      const exclude =
        modeRef.current === 'update' && subdomainRef.current
          ? `&excludeSubdomain=${encodeURIComponent(subdomainRef.current)}`
          : '';
      const response = await fetch(
        `/api/validate-subdomain?${field}=${encodeURIComponent(value)}${exclude}`
      );
      const result = await response.json();
      if (!response.ok) {
        setValidationErrors((prev) => ({ ...prev, [field]: result.error }));
      } else {
        setValidationErrors((prev) => ({ ...prev, [field]: '' }));
      }
    } catch {
      // ignore network blips during typing
    } finally {
      setIsCheckingAvailability((prev) => ({ ...prev, [field]: false }));
    }
  };

  const handleFieldChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setValidationErrors((prev) => ({ ...prev, [field]: '' }));

    if (field === 'subdomain') {
      updateFlowActiveRef.current = false;
      setExistsOnStep1(false);
      setOtpRequired(false);
      setUpdateToken('');
      setMode('create');
      const domainValidation = validateDomain(value);
      if (value && !domainValidation.valid) {
        setValidationErrors((prev) => ({ ...prev, subdomain: domainValidation.message }));
      }
      return;
    }

    if (field === 'email') {
      if (value && !validateEmail(value)) {
        setValidationErrors((prev) => ({
          ...prev,
          email: 'कृपया वैध ईमेल पत्ता प्रविष्ट करा',
        }));
      } else if (value && validateEmail(value)) {
        setTimeout(() => checkAvailability('email', value), 500);
      }
      return;
    }

    if (field === 'phone') {
      if (value && !validatePhone(value)) {
        setValidationErrors((prev) => ({
          ...prev,
          phone: 'कृपया वैध भारतीय मोबाइल नंबर प्रविष्ट करा (6-9 ने सुरू होणारे 10 अंक)',
        }));
      } else if (value && validatePhone(value)) {
        setTimeout(() => checkAvailability('phone', value), 500);
      }
    }
  };

  const handleDistrictLoadMore = () => {
    if (pagination.districts?.hasMore && !villageLoading.districts) {
      const nextPage = (pagination.districts?.page || 1) + 1;
      fetchDistricts(nextPage, true, districtSearchTerm);
    }
  };

  const handleSubDistrictLoadMore = () => {
    if (pagination.subDistricts?.hasMore && !villageLoading.subDistricts) {
      const nextPage = (pagination.subDistricts?.page || 1) + 1;
      fetchSubDistricts(formData.districtId, nextPage, true);
    }
  };

  const handleVillageLoadMore = () => {
    if (pagination.villages?.hasMore && !villageLoading.villages) {
      const nextPage = (pagination.villages?.page || 1) + 1;
      fetchVillages(formData.subDistrictId, villageSearchTerm, nextPage, true);
    }
  };

  const applyPrefill = (prefill: Partial<SubdomainFormData>) => {
    setFormData((prev) => ({
      ...prev,
      villageName: prefill.villageName || prev.villageName,
      villageNameEn: prefill.villageNameEn || prev.villageNameEn,
      contactPerson: prefill.contactPerson || prev.contactPerson,
      email: prefill.email || prev.email,
      phone: prefill.phone || prev.phone,
      address: prefill.address || prev.address,
      description: prefill.description || prev.description,
      // Keep step-1 location selections as user chose them; only fill names/contact from DB
    }));
  };

  const applyVillageNames = (village: { name?: string; nameMarathi?: string } | null | undefined) => {
    if (!village) return;
    const english = (village.name || '').trim();
    const marathi = (village.nameMarathi || '').trim();
    // Prefer Devanagari Marathi name; never copy English into the Marathi field when Marathi exists
    const hasDevanagari = /[\u0900-\u097F]/.test(marathi);
    setFormData((prev) => ({
      ...prev,
      villageName: hasDevanagari ? marathi : marathi || english,
      villageNameEn: english || prev.villageNameEn,
      villageNameLocal: hasDevanagari ? marathi : marathi || english,
    }));
  };

  const autofillVillageNamesFromSelection = () => {
    if (selectedVillageOption) {
      applyVillageNames(selectedVillageOption);
      return;
    }
    const selectedVillage = villages.find((v) => v.id === formData.villageId);
    applyVillageNames(selectedVillage);
  };

  const sendOtp = async (subdomainOverride?: string) => {
    setOtpSending(true);
    try {
      const res = await fetch('/api/subdomain/register/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subdomain: subdomainOverride ?? subdomainRef.current }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'OTP पाठवता आला नाही');
        return false;
      }
      if (data.maskedEmail) setMaskedEmail(data.maskedEmail);
      toast.success('OTP नोंदणीकृत ईमेलवर पाठवला आहे (1 दिवस वैध)');
      return true;
    } catch {
      toast.error('नेटवर्क त्रुटी');
      return false;
    } finally {
      setOtpSending(false);
    }
  };

  const verifyOtp = async () => {
    if (!otp.trim()) {
      toast.error('कृपया OTP प्रविष्ट करा');
      return;
    }
    setOtpVerifying(true);
    try {
      const res = await fetch('/api/subdomain/register/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subdomain: subdomainRef.current, otp: otp.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'OTP पडताळणी अयशस्वी');
        return;
      }
      setUpdateToken(data.updateToken || '');
      setShowOtpModal(false);
      setOtp('');
      setValidationErrors((prev) => ({ ...prev, email: '', phone: '' }));
      autofillVillageNamesFromSelection();
      setStep('details');
      toast.success('OTP यशस्वी!');
    } catch {
      toast.error('नेटवर्क त्रुटी');
    } finally {
      setOtpVerifying(false);
    }
  };

  const startUpdateFlow = async (subdomainOverride?: string) => {
    const subdomain = subdomainOverride ?? formData.subdomain;
    updateFlowActiveRef.current = true;
    setIsCheckingStep(true);
    try {
      const res = await fetch('/api/subdomain/register/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subdomain }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'तपासणी अयशस्वी');
        return;
      }

      setMode('update');
      if (data.maskedEmail) setMaskedEmail(data.maskedEmail);
      if (data.prefill) applyPrefill(data.prefill);
      // Prefilled email/phone belong to this very subdomain — clear any stale errors
      setValidationErrors((prev) => ({ ...prev, email: '', phone: '' }));

      if (data.otpRequired) {
        setOtpRequired(true);
        setShowOtpModal(true);
        await sendOtp(subdomain);
        return;
      }

      // Bypass OTP
      setOtpRequired(false);
      setUpdateToken(data.updateToken || '');
      autofillVillageNamesFromSelection();
      setStep('details');
      toast.success('OTP बायपास सक्रिय — पुढे जा');
    } catch {
      toast.error('नेटवर्क त्रुटी');
    } finally {
      setIsCheckingStep(false);
    }
  };

  const continueAsNew = async () => {
    const domainValidation = validateDomain(formData.subdomain);
    if (!domainValidation.valid) {
      toast.error(domainValidation.message);
      return;
    }
    if (!formData.districtId || !formData.subDistrictId || !formData.villageId) {
      toast.error('कृपया जिल्हा, तालुका आणि गाव निवडा');
      return;
    }

    setIsCheckingStep(true);
    try {
      const res = await fetch('/api/subdomain/register/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subdomain: formData.subdomain }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'तपासणी अयशस्वी');
        return;
      }

      if (data.exists) {
        setExistsOnStep1(true);
        setMaskedEmail(data.maskedEmail || '');
        toast.error('हे सबडोमेन आधीच नोंदणीकृत आहे. अपडेट करा किंवा दुसरे नाव वापरा.');
        return;
      }

      setMode('create');
      setExistsOnStep1(false);
      setUpdateToken('');
      autofillVillageNamesFromSelection();
      setStep('details');
    } catch {
      toast.error('नेटवर्क त्रुटी');
    } finally {
      setIsCheckingStep(false);
    }
  };

  // Live check when subdomain typed long enough
  useEffect(() => {
    if (step !== 'location') return;
    if (!formData.subdomain || formData.subdomain.length < 3) {
      setExistsOnStep1(false);
      return;
    }
    if (!validateDomain(formData.subdomain).valid) return;

    const timer = setTimeout(async () => {
      // Never re-check while an update flow is active: for OTP-bypass subdomains
      // each check call regenerates the update token and would invalidate the
      // token the client already holds ("अवैध अपडेट टोकन").
      if (updateFlowActiveRef.current || modeRef.current === 'update') return;
      try {
        const res = await fetch('/api/subdomain/register/check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subdomain: formData.subdomain }),
        });
        const data = await res.json();
        if (res.ok && data.exists) {
          setExistsOnStep1(true);
          setMaskedEmail(data.maskedEmail || '');
        } else {
          setExistsOnStep1(false);
        }
      } catch {
        // ignore
      }
    }, 450);

    return () => clearTimeout(timer);
  }, [formData.subdomain, step]);

  // Load available / already-taken domain suggestions once the village is selected
  useEffect(() => {
    if (
      step !== 'location' ||
      !formData.districtId ||
      !formData.subDistrictId ||
      !formData.villageId
    ) {
      setDomainSuggestions(null);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoadingSuggestions(true);
      try {
        const params = new URLSearchParams({
          villageId: formData.villageId,
          villageNameEn: formData.villageNameEn,
          villageNameLocal: formData.villageNameLocal,
        });
        const res = await fetch(`/api/subdomain/register/suggestions?${params.toString()}`);
        if (res.ok && !cancelled) {
          setDomainSuggestions(await res.json());
        }
      } catch {
        // ignore network blips
      } finally {
        if (!cancelled) setLoadingSuggestions(false);
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    step,
    formData.districtId,
    formData.subDistrictId,
    formData.villageId,
    formData.villageNameEn,
    formData.villageNameLocal,
  ]);

  // Single-select: picking an available domain fills the field (new process);
  // picking an already-taken domain starts the update (OTP) process automatically.
  const selectSuggestedDomain = (name: string, isTaken: boolean) => {
    if (formData.subdomain === name) return;
    handleFieldChange('subdomain', name);
    if (isTaken) {
      void startUpdateFlow(name);
    }
  };

  const goNextFromDetails = () => {
    if (!formData.villageName.trim() || !formData.villageNameEn.trim()) {
      toast.error('कृपया गावाचे मराठी आणि इंग्रजी नाव भरा');
      return;
    }
    if (!formData.contactPerson.trim()) {
      toast.error('कृपया पूर्ण नाव भरा');
      return;
    }
    if (!validateEmail(formData.email)) {
      toast.error('कृपया वैध ईमेल पत्ता प्रविष्ट करा');
      return;
    }
    if (!validatePhone(formData.phone)) {
      toast.error('कृपया वैध फोन नंबर प्रविष्ट करा');
      return;
    }
    if (validationErrors.email || validationErrors.phone) {
      toast.error('कृपया सर्व त्रुटी दुरुस्त करा');
      return;
    }
    setStep('password');
  };

  const redirectToAdmin = async (payload: {
    subdomain?: string;
    adminUrl?: string;
  }) => {
    const subdomain = payload.subdomain || formData.subdomain;
    toast.success('आपले खाते उघडत आहे...');
    const host = typeof window !== 'undefined' ? window.location.hostname : '';
    const isLocal = host === 'localhost' || host === '127.0.0.1' || host.endsWith('.localhost');
    if (!isLocal && subdomain) {
      window.location.href =
        payload.adminUrl || `https://${subdomain}.mahagp.in/admin`;
      return;
    }
    if (subdomain) {
      // Local dev: browsers resolve *.localhost to 127.0.0.1 and the middleware
      // maps it to the subdomain site. Chromium won't share the session cookie
      // across *.localhost, so hand the session off to the target host.
      const port = window.location.port ? `:${window.location.port}` : '';
      const targetBase = `http://${subdomain}.localhost${port}`;
      try {
        const res = await fetch('/api/auth/local-handoff', {
          method: 'POST',
          credentials: 'include',
        });
        if (res.ok) {
          const { token } = await res.json();
          window.location.href = `${targetBase}/api/auth/local-handoff?token=${encodeURIComponent(
            token
          )}&callbackUrl=${encodeURIComponent('/admin')}`;
          return;
        }
      } catch {
        // fall through to plain redirect
      }
      window.location.href = `${targetBase}/admin`;
      return;
    }
    router.push('/admin');
  };

  const loginWithCredentials = async (payload: {
    credentials?: { username: string; password: string };
  }) => {
    const username = payload.credentials?.username;
    const password = payload.credentials?.password;
    if (!username || !password) {
      toast.error('क्रेडेन्शियल्स उपलब्ध नाहीत. कृपया स्वतः लॉगिन करा.');
      return false;
    }

    const login = await signIn('credentials', {
      username,
      password,
      redirect: false,
    });
    if (!login?.ok) {
      toast.error('लॉगिन अयशस्वी. कृपया क्रेडेन्शियल्सने स्वतः लॉगिन करा.');
      return false;
    }
    return true;
  };

  const openAdminAccount = async (payload: {
    subdomain?: string;
    credentials?: { username: string; password: string };
    adminUrl?: string;
    mode?: 'create' | 'update';
    hasWebsiteContent?: boolean;
    skipContentPrompt?: boolean;
  }) => {
    const updateMode = payload.mode === 'update' || mode === 'update';
    const hasContent =
      payload.hasWebsiteContent === true || submissionData?.hasWebsiteContent === true;

    // For account updates with existing website data, ask keep vs reset first
    if (!payload.skipContentPrompt && updateMode && hasContent) {
      setShowContentChoiceModal(true);
      return false;
    }

    setIsOpeningAccount(true);
    try {
      const ok = await loginWithCredentials(payload);
      if (!ok) return false;
      redirectToAdmin(payload);
      return true;
    } catch {
      toast.error('खाते उघडता आले नाही');
      return false;
    } finally {
      setIsOpeningAccount(false);
    }
  };

  const handleKeepExistingContent = async () => {
    if (!submissionData) return;
    setIsApplyingContentChoice(true);
    try {
      const ok = await loginWithCredentials(submissionData);
      if (!ok) return;
      setShowContentChoiceModal(false);
      toast.success('मागील माहिती जशी आहे तशी ठेवली');
      redirectToAdmin(submissionData);
    } catch {
      toast.error('खाते उघडता आले नाही');
    } finally {
      setIsApplyingContentChoice(false);
    }
  };

  const handleResetToDefaultContent = async () => {
    if (!submissionData) return;
    setIsApplyingContentChoice(true);
    try {
      const ok = await loginWithCredentials(submissionData);
      if (!ok) return;

      const resetRes = await fetch('/api/admin/website-content/reset', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      if (!resetRes.ok) {
        const err = await resetRes.json().catch(() => ({}));
        toast.error(err.error || 'डीफॉल्ट रीसेट अयशस्वी. मागील माहिती जशी आहे तशी ठेवली.');
        setShowContentChoiceModal(false);
        redirectToAdmin(submissionData);
        return;
      }

      setShowContentChoiceModal(false);
      toast.success('माहिती डीफॉल्ट टेम्प्लेटवर रीसेट झाली');
      redirectToAdmin(submissionData);
    } catch {
      toast.error('रीसेट / लॉगिन अयशस्वी');
    } finally {
      setIsApplyingContentChoice(false);
    }
  };

  const submitRegistration = async () => {
    if (!formData.password || formData.password.length < 6) {
      toast.error('पासवर्ड किमान 6 अक्षरे असावा');
      return;
    }
    if (mode === 'update' && !updateToken) {
      toast.error('अपडेट अधिकृत नाही. कृपया OTP पुन्हा पडताळा');
      setStep('location');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/subdomain/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          mode,
          updateToken: mode === 'update' ? updateToken : undefined,
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        toast.error(result.error || 'नोंदणी अयशस्वी');
        return;
      }

      setSubmissionData({
        ...result,
        mode: result.mode || mode,
        hasWebsiteContent: !!result.hasWebsiteContent,
      });
      setStep('success');
      toast.success(result.message || 'यशस्वी!');
      // Stay on success screen so user can take a screenshot, then open account via button
    } catch {
      toast.error('नेटवर्क त्रुटी. कृपया पुन्हा प्रयत्न करा.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const stepIndex = progressSteps.indexOf(
    step === 'success' ? 'password' : (step as (typeof progressSteps)[number])
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-emerald-50 py-10 px-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-3">
            आपल्या गावाची वेबसाइट तयार करा
          </h1>
          <p className="text-lg text-slate-600">
            आपला स्वतःचा सबडोमेन मिळवा आणि आपली ग्रामपंचायत वेबसाइट तयार करण्यास सुरुवात करा
          </p>
        </div>

        {step !== 'success' && (
          <div className="mb-6 flex items-center justify-between gap-2">
            {progressSteps.map((s, i) => (
              <div key={s} className="flex-1 text-center">
                <div
                  className={`mx-auto mb-1 flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold ${
                    i <= stepIndex
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {i + 1}
                </div>
                <p className="text-[11px] md:text-xs text-slate-600">{STEP_LABELS[s]}</p>
              </div>
            ))}
          </div>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-6 w-6 text-sky-600" />
              सबडोमेन नोंदणी
            </CardTitle>
            <CardDescription>
              {step === 'location' && 'जिल्हा, तालुका, गाव आणि सबडोमेन निवडा'}
              {step === 'details' && 'संपर्क माहिती आणि गावाचे नाव तपासा / भरा'}
              {step === 'password' && 'पासवर्ड सेट करा (डीफॉल्ट: admin123)'}
              {step === 'success' && 'नोंदणी पूर्ण'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {step === 'location' && (
              <>
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    जिल्हा निवडा / Select District
                  </Label>
                  <InfiniteSelect
                    options={districts.map((d) => ({
                      id: d.id,
                      name: d.name,
                      nameMarathi: d.nameMarathi,
                    }))}
                    value={formData.districtId}
                    onChange={(value, option) => {
                      const selectedDistrict =
                        option || districts.find((d) => d.id === value);
                      setSelectedVillageOption(null);
                      setExistsOnStep1(false);
                      setFormData({
                        ...formData,
                        districtId: value,
                        districtName: selectedDistrict?.name || '',
                        subDistrictId: '',
                        subDistrictName: '',
                        villageId: '',
                        villageNameLocal: '',
                        villageName: '',
                        villageNameEn: '',
                        subdomain: '',
                      });
                      setValidationErrors((prev) => ({ ...prev, subdomain: '' }));
                      clearSubDistricts();
                      clearVillages();
                      if (value) fetchSubDistricts(value);
                    }}
                    placeholder="जिल्हा निवडा / Select District"
                    loading={villageLoading.districts}
                    hasMore={pagination.districts?.hasMore || false}
                    onLoadMore={handleDistrictLoadMore}
                    searchTerm={districtSearchTerm}
                    onSearchChange={(term) => {
                      setDistrictSearchTerm(term);
                      clearDistricts();
                      fetchDistricts(1, false, term);
                    }}
                    disabled={false}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    तालुका निवडा / Select Sub-District
                  </Label>
                  <InfiniteSelect
                    options={subDistricts.map((sd) => ({
                      id: sd.id,
                      name: sd.name,
                      nameMarathi: sd.nameMarathi,
                    }))}
                    value={formData.subDistrictId}
                    onChange={(value, option) => {
                      const selectedSubDistrict =
                        option || subDistricts.find((sd) => sd.id === value);
                      setSelectedVillageOption(null);
                      setExistsOnStep1(false);
                      setFormData({
                        ...formData,
                        subDistrictId: value,
                        subDistrictName: selectedSubDistrict?.name || '',
                        villageId: '',
                        villageNameLocal: '',
                        villageName: '',
                        villageNameEn: '',
                        subdomain: '',
                      });
                      setValidationErrors((prev) => ({ ...prev, subdomain: '' }));
                      clearVillages();
                      if (value) fetchVillages(value, villageSearchTerm);
                    }}
                    placeholder="तालुका निवडा / Select Sub-District"
                    loading={villageLoading.subDistricts}
                    hasMore={pagination.subDistricts?.hasMore || false}
                    onLoadMore={handleSubDistrictLoadMore}
                    searchTerm={subDistrictSearchTerm}
                    onSearchChange={(term) => {
                      setSubDistrictSearchTerm(term);
                      clearSubDistricts();
                      fetchSubDistricts(formData.districtId, 1, false);
                    }}
                    disabled={!formData.districtId}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <MapPin className="h-4 w-4" />
                    गाव निवडा / Select Village
                  </Label>
                  <InfiniteSelect
                    options={villages.map((v) => ({
                      id: v.id,
                      name: v.name,
                      nameMarathi: v.nameMarathi,
                    }))}
                    value={formData.villageId}
                    onChange={(value, option) => {
                      const selectedVillage =
                        option || villages.find((v) => v.id === value);
                      const english = (selectedVillage?.name || '').trim();
                      const marathi = (selectedVillage?.nameMarathi || '').trim();
                      const hasDevanagari = /[\u0900-\u097F]/.test(marathi);
                      setSelectedVillageOption(
                        selectedVillage
                          ? {
                              name: english,
                              nameMarathi: marathi,
                            }
                          : null
                      );
                      // Leave the subdomain field blank — the user types their own
                      // name or picks one from the suggestions list below.
                      setExistsOnStep1(false);
                      setFormData({
                        ...formData,
                        villageId: value,
                        villageNameLocal: hasDevanagari ? marathi : marathi || english,
                        villageName: hasDevanagari ? marathi : marathi || english,
                        villageNameEn: english,
                      });
                      setValidationErrors((prev) => ({ ...prev, subdomain: '' }));
                    }}
                    placeholder="गाव निवडा / Select Village"
                    loading={villageLoading.villages}
                    hasMore={pagination.villages?.hasMore || false}
                    onLoadMore={handleVillageLoadMore}
                    searchTerm={villageSearchTerm}
                    onSearchChange={(term) => {
                      setVillageSearchTerm(term);
                      clearVillages();
                      fetchVillages(formData.subDistrictId, term, 1, false);
                    }}
                    disabled={!formData.subDistrictId}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="subdomain">सबडोमेन नाव</Label>
                  <div className="flex items-center space-x-2">
                    <Input
                      id="subdomain"
                      value={formData.subdomain}
                      onChange={(e) =>
                        handleFieldChange('subdomain', e.target.value.toLowerCase())
                      }
                      placeholder={
                        formData.districtId &&
                        formData.subDistrictId &&
                        formData.villageId
                          ? 'आपल्या-गावाचे-नाव'
                          : 'आधी जिल्हा, तालुका आणि गाव निवडा'
                      }
                      disabled={
                        !formData.districtId ||
                        !formData.subDistrictId ||
                        !formData.villageId
                      }
                      className={`flex-1 ${validationErrors.subdomain ? 'border-red-500' : ''} ${
                        !formData.districtId ||
                        !formData.subDistrictId ||
                        !formData.villageId
                          ? 'bg-slate-100 cursor-not-allowed'
                          : ''
                      }`}
                    />
                    <Badge variant="outline" className="whitespace-nowrap">
                      .mahagp.in
                    </Badge>
                  </div>
                  <p
                    className={`text-sm ${
                      validationErrors.subdomain ? 'text-red-500' : 'text-slate-500'
                    }`}
                  >
                    {!formData.districtId ||
                    !formData.subDistrictId ||
                    !formData.villageId
                      ? 'सबडोमेन लिहिण्यासाठी आधी जिल्हा, तालुका आणि गाव निवडा'
                      : validationErrors.subdomain ||
                        'फक्त लोअरकेस अक्षरे, संख्या आणि हायफन परवानगी (3-20 अक्षरे)'}
                  </p>
                </div>

                {formData.districtId &&
                  formData.subDistrictId &&
                  formData.villageId &&
                  (loadingSuggestions || (domainSuggestions?.taken.length ?? 0) > 0) && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <p className="text-sm font-medium text-slate-700">
                      या गावासाठी नोंदणीकृत डोमेन / Registered domains for this village
                    </p>
                    {loadingSuggestions ? (
                      <p className="text-sm text-slate-500">डोमेन तपासत आहे...</p>
                    ) : domainSuggestions && domainSuggestions.taken.length > 0 ? (
                      <div className="space-y-1.5">
                        <p className="text-xs text-slate-500">
                          निवडल्यास अपडेट प्रक्रिया (OTP) आपोआप सुरू होईल. नवीन डोमेनसाठी वर स्वतःचे नाव लिहा.
                        </p>
                        {domainSuggestions.taken.map((item) => (
                          <label
                            key={item.subdomain}
                            className="flex cursor-pointer items-center gap-2 rounded-md border border-amber-100 bg-white px-3 py-2 text-sm hover:border-amber-300"
                          >
                            <input
                              type="checkbox"
                              className="h-4 w-4 rounded border-slate-300"
                              checked={formData.subdomain === item.subdomain}
                              onChange={() => selectSuggestedDomain(item.subdomain, true)}
                              disabled={isCheckingStep}
                            />
                            <span className="font-mono text-slate-800">
                              {item.subdomain}.mahagp.in
                            </span>
                            <Badge className="ml-auto bg-amber-100 text-amber-800 hover:bg-amber-100">
                              नोंदणीकृत
                            </Badge>
                          </label>
                        ))}
                      </div>
                    ) : null}
                  </div>
                )}

                {existsOnStep1 && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-3">
                    <p className="text-sm text-amber-900">
                      हे सबडोमेन आधीच नोंदणीकृत आहे
                      {maskedEmail ? ` (${maskedEmail})` : ''}. आपण माहिती अपडेट करू शकता.
                    </p>
                    <Button
                      type="button"
                      className="w-full bg-amber-600 hover:bg-amber-700"
                      disabled={isCheckingStep}
                      onClick={() => startUpdateFlow()}
                    >
                      {isCheckingStep ? 'तपासत आहे...' : 'ही डोमेन अपडेट करा'}
                    </Button>
                  </div>
                )}

                {!existsOnStep1 && (
                  <Button
                    type="button"
                    className="w-full"
                    disabled={
                      isCheckingStep ||
                      !validateSubdomain(formData.subdomain) ||
                      !!validationErrors.subdomain ||
                      !formData.districtId ||
                      !formData.subDistrictId ||
                      !formData.villageId
                    }
                    onClick={continueAsNew}
                  >
                    {isCheckingStep ? 'तपासत आहे...' : 'पुढे जा'}
                  </Button>
                )}
              </>
            )}

            {step === 'details' && (
              <>
                <div className="rounded-lg border border-sky-100 bg-sky-50 p-3 text-sm text-sky-900">
                  ही संपर्क माहिती नंतर बदलता येते. कृपया योग्य तपशील भरा.
                </div>
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold flex items-center gap-2">
                    <User className="h-5 w-5" />
                    संपर्क माहिती
                  </h3>
                  <div className="space-y-2">
                    <Label htmlFor="contactPerson">पूर्ण नाव</Label>
                    <Input
                      id="contactPerson"
                      value={formData.contactPerson}
                      onChange={(e) =>
                        setFormData({ ...formData, contactPerson: e.target.value })
                      }
                      placeholder="पूर्ण नाव"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="phone">फोन नंबर</Label>
                      <Input
                        id="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => handleFieldChange('phone', e.target.value)}
                        placeholder="+91 9876543210"
                        className={validationErrors.phone ? 'border-red-500' : ''}
                      />
                      {validationErrors.phone && (
                        <p className="text-sm text-red-500">{validationErrors.phone}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">ईमेल</Label>
                      <Input
                        id="email"
                        type="email"
                        value={formData.email}
                        onChange={(e) => handleFieldChange('email', e.target.value)}
                        placeholder="village@example.com"
                        className={validationErrors.email ? 'border-red-500' : ''}
                      />
                      {validationErrors.email && (
                        <p className="text-sm text-red-500">{validationErrors.email}</p>
                      )}
                      {isCheckingAvailability.email && (
                        <p className="text-sm text-sky-500">तपासत आहे...</p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">गावाचे नाव</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="villageName">गावाचे नाव (मराठी)</Label>
                      <Input
                        id="villageName"
                        value={formData.villageName}
                        onChange={(e) =>
                          setFormData({ ...formData, villageName: e.target.value })
                        }
                        placeholder="गावाचे नाव"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="villageNameEn">गावाचे नाव (इंग्रजी)</Label>
                      <Input
                        id="villageNameEn"
                        value={formData.villageNameEn}
                        onChange={(e) =>
                          setFormData({ ...formData, villageNameEn: e.target.value })
                        }
                        placeholder="Village Name"
                      />
                    </div>
                  </div>
                  <p className="text-sm text-slate-500">
                    गाव निवडीनुसार आपोआप भरले आहे. गरज असल्यास संपादित करा.
                  </p>
                </div>

                <div className="flex gap-3">
                  <Button type="button" variant="outline" onClick={() => setStep('location')}>
                    मागे
                  </Button>
                  <Button type="button" className="flex-1" onClick={goNextFromDetails}>
                    पुढे जा
                  </Button>
                </div>
              </>
            )}

            {step === 'password' && (
              <>
                <div className="space-y-2">
                  <Label htmlFor="password" className="flex items-center gap-2">
                    <Lock className="h-4 w-4" />
                    व्यवस्थापक पासवर्ड
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={formData.password}
                      onChange={(e) =>
                        setFormData({ ...formData, password: e.target.value })
                      }
                      className="pr-10"
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                      onClick={() => setShowPassword((v) => !v)}
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="text-sm text-slate-500">
                    डीफॉल्ट पासवर्ड <code className="bg-slate-100 px-1 rounded">admin123</code>{' '}
                    आहे. आपण बदलू शकता. पासवर्ड दृश्यमान आहे.
                  </p>
                </div>
                <div className="flex gap-3">
                  <Button type="button" variant="outline" onClick={() => setStep('details')}>
                    मागे
                  </Button>
                  <Button
                    type="button"
                    className="flex-1"
                    disabled={isSubmitting}
                    onClick={submitRegistration}
                  >
                    {isSubmitting
                      ? mode === 'update'
                        ? 'अपडेट होत आहे...'
                        : 'तयार होत आहे...'
                      : mode === 'update'
                        ? 'डोमेन अपडेट करा'
                        : 'माझी गावाची वेबसाइट तयार करा'}
                  </Button>
                </div>
              </>
            )}

            {step === 'success' && submissionData && (
              <div className="text-center space-y-4">
                <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
                  <CheckCircle className="h-8 w-8 text-emerald-600" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900">नोंदणी यशस्वी!</h2>
                <p className="text-slate-600">
                  आपला सबडोमेन{' '}
                  <strong>
                    {submissionData.subdomain || formData.subdomain}.mahagp.in
                  </strong>{' '}
                  तयार / अपडेट झाला आहे.
                </p>

                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-left space-y-3">
                  <p className="text-sm font-medium text-amber-900 flex items-center gap-2">
                    <Camera className="h-4 w-4" />
                    कृपया या क्रेडेन्शियल्सचा स्क्रीनशॉट घ्या आणि सुरक्षित ठेवा.
                  </p>
                  <div>
                    <span className="font-semibold text-slate-700">व्यवस्थापक URL:</span>
                    <br />
                    <code className="text-sky-700 text-sm break-all">
                      {submissionData.adminUrl}
                    </code>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">वापरकर्ता नाव:</span>
                    <br />
                    <code className="bg-white px-2 py-1 rounded border">
                      {submissionData.credentials?.username}
                    </code>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-700">पासवर्ड:</span>
                    <br />
                    <code className="bg-white px-2 py-1 rounded border">
                      {submissionData.credentials?.password}
                    </code>
                  </div>
                </div>

                <div className="flex flex-col gap-3 sm:flex-row">
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full sm:flex-1 border-amber-300 text-amber-900 hover:bg-amber-50"
                    disabled={
                      isDownloadingScreenshot ||
                      !submissionData.credentials?.username ||
                      !submissionData.credentials?.password
                    }
                    onClick={() => {
                      if (!submissionData.credentials) return;
                      setIsDownloadingScreenshot(true);
                      try {
                        const subdomain =
                          submissionData.subdomain || formData.subdomain;
                        downloadCredentialsScreenshot({
                          subdomain,
                          adminUrl:
                            submissionData.adminUrl ||
                            `https://${subdomain}.mahagp.in/admin`,
                          username: submissionData.credentials.username,
                          password: submissionData.credentials.password,
                          villageName: formData.villageName || formData.villageNameEn,
                        });
                        toast.success('स्क्रीनशॉट डाउनलोड झाला');
                      } catch {
                        toast.error('स्क्रीनशॉट डाउनलोड अयशस्वी');
                      } finally {
                        setIsDownloadingScreenshot(false);
                      }
                    }}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    {isDownloadingScreenshot
                      ? 'डाउनलोड होत आहे...'
                      : 'स्क्रीनशॉट डाउनलोड करा'}
                  </Button>
                  <Button
                    type="button"
                    className="w-full sm:flex-1"
                    disabled={
                      isOpeningAccount ||
                      isApplyingContentChoice ||
                      !submissionData.credentials?.username ||
                      !submissionData.credentials?.password
                    }
                    onClick={() =>
                      void openAdminAccount({
                        ...submissionData,
                        mode: submissionData.mode || mode,
                        hasWebsiteContent: submissionData.hasWebsiteContent,
                      })
                    }
                  >
                    {isOpeningAccount ? 'उघडत आहे...' : 'आपले खाते उघडा'}
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {step === 'location' && (
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-4">
              <div className="text-center">
                <Globe className="h-8 w-8 text-sky-600 mx-auto mb-2" />
                <h3 className="font-semibold">स्वतःचा सबडोमेन</h3>
                <p className="text-sm text-slate-600">आपल्या गावाला स्वतःचा वेबसाइट URL मिळतो</p>
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-center">
                <Mail className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
                <h3 className="font-semibold">सोपे व्यवस्थापन</h3>
                <p className="text-sm text-slate-600">सामग्री अपडेट करण्यासाठी सोपे व्यवस्थापक पॅनेल</p>
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-center">
                <User className="h-8 w-8 text-indigo-600 mx-auto mb-2" />
                <h3 className="font-semibold">व्यावसायिक डिझाइन</h3>
                <p className="text-sm text-slate-600">सुंदर, प्रतिक्रियाशील वेबसाइट टेम्प्लेट</p>
              </div>
            </Card>
          </div>
        )}
      </div>

      {showContentChoiceModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-lg relative">
            <button
              type="button"
              className="absolute right-3 top-3 text-slate-400 hover:text-slate-700"
              disabled={isApplyingContentChoice}
              onClick={() => setShowContentChoiceModal(false)}
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
            <CardHeader>
              <CardTitle>मागील माहिती काय करायची?</CardTitle>
              <CardDescription className="text-base text-slate-700 leading-relaxed pt-1">
                या सबडोमेनवर आधीची वेबसाइट माहिती आढळली आहे. खाते उघडण्यापूर्वी निवडा:
                <br />
                <strong>मागील माहिती ठेवायची</strong> की <strong>डीफॉल्ट टेम्प्लेटवर रीसेट करायचे</strong>?
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-md p-3">
                टीप: &quot;मागील माहिती ठेवा&quot; निवडल्यास जुनी माहिती हटवली जाणार नाही.
                &quot;डीफॉल्ट रीसेट&quot; निवडल्यास सध्याची वेबसाइट माहिती काढून डीफॉल्ट टेम्प्लेट लागू होईल
                (खाते / लॉगिन / सब्स्क्रिप्शन सुरक्षित राहतील).
              </p>
              <Button
                type="button"
                className="w-full"
                disabled={isApplyingContentChoice}
                onClick={() => void handleKeepExistingContent()}
              >
                {isApplyingContentChoice ? 'कृपया थांबा...' : 'मागील माहिती ठेवा'}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full border-red-200 text-red-700 hover:bg-red-50"
                disabled={isApplyingContentChoice}
                onClick={() => void handleResetToDefaultContent()}
              >
                {isApplyingContentChoice ? 'रीसेट होत आहे...' : 'डीफॉल्ट टेम्प्लेटवर रीसेट करा'}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="w-full"
                disabled={isApplyingContentChoice}
                onClick={() => setShowContentChoiceModal(false)}
              >
                रद्द करा
              </Button>
            </CardContent>
          </Card>
        </div>
      )}

      {showOtpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <Card className="w-full max-w-md relative">
            <button
              type="button"
              className="absolute right-3 top-3 text-slate-400 hover:text-slate-700"
              onClick={() => setShowOtpModal(false)}
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
            <CardHeader>
              <CardTitle>OTP पडताळणी</CardTitle>
              <CardDescription>
                नोंदणीकृत ईमेल{maskedEmail ? ` (${maskedEmail})` : ''} वर OTP पाठवला आहे. OTP 1
                दिवस वैध आहे.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="otp">OTP प्रविष्ट करा</Label>
                <Input
                  id="otp"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="6-अंकी OTP"
                  inputMode="numeric"
                  autoFocus
                />
              </div>
              <div className="flex flex-col gap-2">
                <Button type="button" disabled={otpVerifying || !otp} onClick={verifyOtp}>
                  {otpVerifying ? 'पडताळत आहे...' : 'OTP पडताळा'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={otpSending}
                  onClick={() => sendOtp()}
                >
                  {otpSending ? 'पाठवत आहे...' : 'OTP पुन्हा पाठवा'}
                </Button>
              </div>
              {otpRequired && (
                <p className="text-xs text-slate-500 text-center">
                  ईमेल न मिळाल्यास स्पॅम फोल्डर तपासा किंवा पुन्हा पाठवा.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
