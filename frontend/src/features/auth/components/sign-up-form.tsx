import { Eye,EyeOff,UserRoundPlus } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useActionState,useState } from "react";
import { Alert,AlertDescription,AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field,FieldGroup,FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup,InputGroupAddon,InputGroupButton,InputGroupInput } from "@/components/ui/input-group";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { subscriptionsService, publicPlanPath } from "@/features/subscriptions/api/subscriptions.api";
import { usePublicPlans } from "@/features/subscriptions/hooks/use-subscriptions";
import type { SubscriptionPlan } from "@/features/subscriptions/types/subscription.types";
import { money } from "@/lib/money";
import { Spinner } from "@/components/ui/spinner";
import { saleCurrency } from "@/lib/money";
import { errorMessage } from "@/lib/api";
import { useRegisterTenant } from "@/features/auth/hooks/use-session";

type SignUpState = {
  message: string | null;
  attempt: number;
};

export function SignUpForm({ initialPrice = "", initialCatalog = "" }: { initialPrice?: string; initialCatalog?: string }) {
  const plans = usePublicPlans();
  const selectedCatalog = useQuery({
    queryKey: ["subscription-public", "plan", initialCatalog],
    queryFn: ({ signal }) => subscriptionsService.read<SubscriptionPlan>(publicPlanPath + "/" + encodeURIComponent(initialCatalog), signal),
    enabled: /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(initialCatalog) && initialCatalog.length <= 80,
  });
  const [priceSlug, setPriceSlug] = useState(initialPrice);
  const [startTrial, setStartTrial] = useState(false);
  const visible = plans.data?.pages.flatMap(page => page.rows) ?? [];
  const catalog = selectedCatalog.data && !visible.some(plan => plan.slug === selectedCatalog.data?.slug)
    ? [...visible, selectedCatalog.data] : visible;
  const prices = catalog.flatMap(plan => (plan.versions[0]?.prices ?? []).map(price => ({
    ...price, planName: plan.name, trialDays: plan.versions[0]?.trialDays ?? 0,
  })));
  const selected = prices.find(price => price.slug === priceSlug);
  const register = useRegisterTenant();
  const [businessName, setBusinessName] = useState("");
  const [outletName, setOutletName] = useState("Main Branch");
  const [timeZone, setTimeZone] = useState(() => Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kathmandu");
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(false);
  const [state, submit, pending] = useActionState(
    async (previous: SignUpState): Promise<SignUpState> => {
      if (!businessName.trim() || !outletName.trim() || !ownerName.trim() || !email.includes("@")) {
        return { message: "Fill in your café name, first outlet, owner name, and work email.", attempt: previous.attempt + 1 };
      }
      if (priceSlug && !selected) {
        return { message: "Select a published plan or continue without a plan.", attempt: previous.attempt + 1 };
      }
      if (password.length < 12) {
        return { message: "Password must be at least 12 characters.", attempt: previous.attempt + 1 };
      }
      try {
        await register.mutateAsync({
          businessName: businessName.trim(),
          outletName: outletName.trim(),
          timeZone: timeZone.trim() || "Asia/Kathmandu",
          currency: saleCurrency,
          ownerName: ownerName.trim(),
          email: email.trim(),
          password,
          rememberDevice,
          ...(selected ? { subscription: { priceSlug: selected.slug, startTrial: startTrial && selected.trialDays > 0 } } : {}),
        });
        return { message: null, attempt: previous.attempt + 1 };
      } catch (error) {
        return {
          message: errorMessage(error, "Could not create your café account. Try again."),
          attempt: previous.attempt + 1,
        };
      }
    },
    { message: null, attempt: 0 },
  );

  return (
    <form id="sign-up-form" className="mt-6" action={submit} noValidate aria-busy={pending}>
      <FieldGroup>
        {state.message && (
          <Alert variant="destructive">
            <AlertTitle>Could not create account</AlertTitle>
            <AlertDescription>{state.message}</AlertDescription>
          </Alert>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="reg-business">Café / Business name</FieldLabel>
            <Input id="reg-business" className="h-10" value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Himalayan Roast" />
          </Field>
          <Field>
            <FieldLabel htmlFor="reg-outlet">First outlet name</FieldLabel>
            <Input id="reg-outlet" className="h-10" value={outletName} onChange={(e) => setOutletName(e.target.value)} placeholder="Main Branch" />
          </Field>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="reg-tz">Time zone</FieldLabel>
            <Input id="reg-tz" className="h-10" value={timeZone} onChange={(e) => setTimeZone(e.target.value)} placeholder="Asia/Kathmandu" />
          </Field>
          <Field>
            <FieldLabel htmlFor="reg-currency">Currency</FieldLabel>
            <Input id="reg-currency" className="h-10" value={saleCurrency} readOnly />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="reg-owner">Your full name</FieldLabel>
          <Input id="reg-owner" className="h-10" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} placeholder="Aarav Shrestha" />
        </Field>
        <Field>
          <FieldLabel htmlFor="reg-email">Work email</FieldLabel>
          <Input id="reg-email" type="email" autoComplete="email" className="h-10" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="owner@yourcafe.com" />
        </Field>
        <Field>
          <FieldLabel htmlFor="reg-password">Password (12+ characters)</FieldLabel>
          <InputGroup className="h-10">
            <InputGroupInput
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              className="h-10"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                size="icon-sm"
                className="size-8"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <EyeOff /> : <Eye />}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </Field>
        {(prices.length > 0 || priceSlug) && <Field>
          <FieldLabel htmlFor="registration-plan">Subscription plan</FieldLabel>
          <NativeSelect id="registration-plan" value={priceSlug} onChange={event => { setPriceSlug(event.target.value); setStartTrial(false); }}>
            <NativeSelectOption value="">Choose later</NativeSelectOption>
            {priceSlug && !selected && <NativeSelectOption value={priceSlug} disabled>Selected price unavailable</NativeSelectOption>}
            {prices.map(price => <NativeSelectOption key={price.slug} value={price.slug}>
              {price.planName} · {price.interval} · {money(price.amountMinor)}
            </NativeSelectOption>)}
          </NativeSelect>
          {plans.hasNextPage && <Button type="button" variant="outline" disabled={plans.isFetchingNextPage} onClick={() => void plans.fetchNextPage()}>More plans</Button>}
        </Field>}
        {selected && selected.trialDays > 0 && <Field orientation="horizontal">
          <Checkbox id="reg-trial" checked={startTrial} onCheckedChange={checked => setStartTrial(checked === true)} />
          <FieldLabel htmlFor="reg-trial">Start a {selected.trialDays}-day trial</FieldLabel>
        </Field>}
        <Field orientation="horizontal" className="min-h-10">
          <Checkbox id="reg-remember" checked={rememberDevice} onCheckedChange={(c) => setRememberDevice(c === true)} />
          <FieldLabel htmlFor="reg-remember">Remember this device</FieldLabel>
        </Field>
        <Button type="submit" disabled={pending} className="h-10 w-full">
          {pending ? <Spinner data-icon="inline-start" aria-hidden="true" /> : <UserRoundPlus data-icon="inline-start" />}
          {pending ? "Creating café…" : "Create café account"}
        </Button>
      </FieldGroup>
    </form>
  );
}
