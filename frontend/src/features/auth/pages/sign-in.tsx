import { validateSignInFields } from "@/features/auth/schemas/sign-in.validation";
import { SignUpForm } from "@/features/auth/components/sign-up-form";
import { Eye,EyeOff,KeyRound,LogIn,UserRoundPlus } from "lucide-react";
import { useActionState,useEffect,useId,useRef,useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useFormStatus } from "react-dom";
import { ActionModal } from "@/components/dialogs/action-modal";
import { Alert,AlertDescription,AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button,buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field,FieldError,FieldGroup,FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup,InputGroupAddon,InputGroupButton,InputGroupInput } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fieldErrorMessage } from "@/lib/api-error";
import { errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";
import { useServiceReadiness } from "@/features/system/hooks/use-service-readiness";
import { useSignIn } from "@/features/auth/hooks/use-session";
import { CafeMark } from "@/components/common/cafe-mark";

const ssoUrl = import.meta.env.VITE_SSO_URL;
const accessUrl = import.meta.env.VITE_ACCESS_REQUEST_URL;

type SignInState = {
  message: string | null;
  email?: string;
  password?: string;
  attempt: number;
};

function SignInButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="h-10 w-full">
      {pending ? <Spinner data-icon="inline-start" aria-hidden="true" /> : <LogIn data-icon="inline-start" />}
      {pending ? "Signing in" : "Sign in"}
    </Button>
  );
}

export function SignIn() {
  const [query] = useSearchParams();
  const [mode, setMode] = useState<"signin" | "signup">(() => query.get("plan") ? "signup" : "signin");
  const signIn = useSignIn();
  const readiness = useServiceReadiness();
  const summaryRef = useRef<HTMLDivElement>(null);
  const summaryTitleId = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDevice, setRememberDevice] = useState(false);
  const [state, submit, pending] = useActionState(
    async (previous: SignInState, formData: FormData): Promise<SignInState> => {
      const identifier = String(formData.get("email") ?? "").trim();
      const nextPassword = String(formData.get("password") ?? "");
      const { emailError, passwordError } = validateSignInFields(identifier, nextPassword);

      if (emailError || passwordError) {
        return { message: "Check the highlighted fields.", email: emailError, password: passwordError, attempt: previous.attempt + 1 };
      }

      try {
        await signIn.mutateAsync({
          identifier,
          password: nextPassword,
          rememberDevice: formData.has("rememberDevice"),
        });
        return { message: null, attempt: previous.attempt + 1 };
      } catch (error) {
        return {
          message: errorMessage(error, "The service is unavailable. Try again."),
          email: fieldErrorMessage(error, "identifier"),
          password: fieldErrorMessage(error, "password"),
          attempt: previous.attempt + 1,
        };
      }
    },
    { message: null, attempt: 0 },
  );

  useEffect(() => {
    if (state.message) summaryRef.current?.focus();
  }, [state.attempt, state.message]);

  const serviceLabel = readiness.isPending ? "Checking the service" : readiness.isSuccess ? "Service connected" : "Service unavailable";

  return (
    <main className="login-layout">
      <a className="skip-link" href="#sign-in-form">Skip to sign in</a>
      <section className="login-stage" aria-label="Cafe Pos">
        <img
          src="/images/cafe-login.jpg"
          alt="Cafe counter in warm light"
          width={1280}
          height={1600}
          decoding="async"
          fetchPriority="high"
          className="login-photo"
        />
        <div className="login-scrim" aria-hidden="true" />
        <div className="login-sign">
          <div className="login-brand" aria-label="Cafe Pos">
            <CafeMark />
            <span>Cafe Pos</span>
          </div>
          <div>
            <h1>From the first pour to close.</h1>
            <p>Take orders, keep the kitchen moving, and close every outlet from the same workspace.</p>
          </div>
        </div>
      </section>

      <section className="login-panel" aria-labelledby="sign-in-title">
        <div className="login-form">
          <Tabs
            value={mode}
            onValueChange={(value) => {
              if (value === "signin" || value === "signup") setMode(value);
            }}
            className="mb-5 w-fit"
          >
            <TabsList aria-label="Authentication mode">
              <TabsTrigger value="signin">Sign in</TabsTrigger>
              <TabsTrigger value="signup">Create café</TabsTrigger>
            </TabsList>
          </Tabs>
          <header className="flex flex-col gap-2.5">
            <h2 id="sign-in-title" className="font-display text-3xl font-semibold tracking-tight text-foreground">
              {mode === "signin" ? "Sign in" : "Create your café"}
            </h2>
            <p className="max-w-[40ch] text-sm leading-6 text-muted-foreground">
              {mode === "signin"
                ? "Use your staff email to open your workspace."
                : "Set up your business, first outlet, and owner account in one step."}
            </p>
          </header>

          {mode === "signup" ? (
            <SignUpForm initialPrice={query.get("plan") ?? ""} initialCatalog={query.get("catalog") ?? ""} />
          ) : (
            <>
              <form id="sign-in-form" className="mt-8" action={submit} noValidate aria-busy={pending}>
                <p className="sr-only" role="status">{pending ? "Signing in" : ""}</p>
                <FieldGroup>
                  {state.message && (
                    <Alert ref={summaryRef} tabIndex={-1} variant="destructive" className="login-summary" aria-labelledby={summaryTitleId}>
                      <AlertTitle>
                        <h3 id={summaryTitleId}>Could not sign in</h3>
                      </AlertTitle>
                      <AlertDescription>
                        <p>{state.message}</p>
                        <ul className="mt-2 flex flex-col gap-1">
                          {state.email && <li><a href="#email">Email: {state.email}</a></li>}
                          {state.password && <li><a href="#password">Password: {state.password}</a></li>}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}

                  <Field data-invalid={state.email ? true : undefined}>
                    <FieldLabel htmlFor="email">Email</FieldLabel>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      autoComplete="username"
                      inputMode="email"
                      spellCheck={false}
                      className="h-10"
                      value={email}
                      aria-invalid={state.email ? true : undefined}
                      aria-describedby={state.email ? "email-error" : undefined}
                      onChange={(event) => setEmail(event.target.value)}
                    />
                    {state.email && <FieldError id="email-error">{state.email}</FieldError>}
                  </Field>

                  <Field data-invalid={state.password ? true : undefined}>
                    <FieldLabel htmlFor="password">Password</FieldLabel>
                    <InputGroup className="h-10">
                      <InputGroupInput
                        id="password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        className="h-10"
                        value={password}
                        aria-invalid={state.password ? true : undefined}
                        aria-describedby={state.password ? "password-error" : undefined}
                        onChange={(event) => setPassword(event.target.value)}
                      />
                      <InputGroupAddon align="inline-end">
                        <InputGroupButton
                          size="icon-sm"
                          className="size-8"
                          aria-pressed={showPassword}
                          aria-label={showPassword ? "Hide password" : "Show password"}
                          onClick={() => setShowPassword((current) => !current)}
                        >
                          {showPassword ? <EyeOff /> : <Eye />}
                        </InputGroupButton>
                      </InputGroupAddon>
                    </InputGroup>
                    {state.password && <FieldError id="password-error">{state.password}</FieldError>}
                  </Field>

                  <Field orientation="horizontal" className="min-h-10">
                    <Checkbox
                      id="rememberDevice"
                      name="rememberDevice"
                      checked={rememberDevice}
                      onCheckedChange={(checked) => setRememberDevice(checked === true)}
                    />
                    <FieldLabel htmlFor="rememberDevice">Remember this device</FieldLabel>
                  </Field>

                  <SignInButton />
                </FieldGroup>
              </form>

              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <ActionModal
                  title="Workplace sign-in"
                  description={ssoUrl ? "Continue to your workplace sign-in provider." : "Workplace sign-in is unavailable. Use your staff email and password."}
                  icon={KeyRound}
                  action={ssoUrl && <a href={ssoUrl} className={buttonVariants({ className: "h-10" })}>Continue</a>}
                  trigger={<Button type="button" variant="outline" className="h-10 w-full">Workplace sign-in</Button>}
                />
                <ActionModal
                  title="Request staff access"
                  description={accessUrl ? "Use your workplace access request page to ask for a staff account." : "Ask a Cafe Pos administrator to create your account and assign an outlet."}
                  icon={UserRoundPlus}
                  action={accessUrl && <a href={accessUrl} className={buttonVariants({ className: "h-10" })}>Open access request</a>}
                  trigger={<Button type="button" variant="outline" className="h-10 w-full">Request access</Button>}
                />
              </div>
            </>
          )}

          <footer className="mt-8 flex flex-wrap items-center gap-3">
            <Badge variant={readiness.isError ? "destructive" : "secondary"} className="h-7 px-2.5">
              <span aria-hidden="true" className={cn("size-2 rounded-full", readiness.isSuccess ? "bg-success" : "bg-muted-foreground")} />
              <span role="status">{serviceLabel}</span>
            </Badge>
            <Link to="/pricing" className={buttonVariants({ variant: "link" })}>View plans</Link>
          </footer>
        </div>
      </section>
    </main>
  );
}
