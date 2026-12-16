"use client";

import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Building2, ShieldCheck, Smartphone } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { useI18n } from "@/i18n/provider";

type AuthCopy = "signIn" | "signUp" | "reset" | "update" | "admin";

const COPY_KEYS: Record<AuthCopy, { title: string; description: string }> = {
  signIn: { title: "auth.signInTitle", description: "auth.signInBody" },
  signUp: { title: "auth.signUpTitle", description: "auth.signUpBody" },
  reset: { title: "auth.resetTitle", description: "auth.resetBody" },
  update: { title: "auth.updateTitle", description: "auth.updateBody" },
  admin: { title: "auth.adminTitle", description: "auth.adminBody" },
};

const PANEL_POINTS = [
  { icon: ShieldCheck, textKey: "auth.panelPoint1" as const },
  { icon: Building2, textKey: "auth.panelPoint2" as const },
  { icon: Smartphone, textKey: "auth.panelPoint3" as const },
];

type AuthFormShellProps = {
  copy: AuthCopy;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
};

export function AuthFormShell({
  copy,
  children,
  footer,
  wide = false,
}: AuthFormShellProps) {
  const { t } = useI18n();
  const keys = COPY_KEYS[copy];

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-forest text-forest-foreground lg:flex lg:min-h-dvh lg:flex-col">
        <Image
          src="/marketing/auth-society-panel.jpg"
          alt={t("auth.panelImageAlt")}
          fill
          priority
          sizes="50vw"
          className="object-cover object-center"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-[color-mix(in_srgb,var(--theme-forest)_92%,black)] via-[color-mix(in_srgb,var(--theme-forest)_55%,transparent)] to-[color-mix(in_srgb,var(--theme-forest)_28%,transparent)]"
        />
        <div className="relative z-[1] flex h-full flex-col justify-between px-10 py-12 xl:px-14">
          <Logo href="/" tone="inverse" />
          <div className="max-w-md space-y-6">
            <h2 className="text-4xl font-semibold tracking-tight text-balance xl:text-[2.75rem] xl:leading-tight">
              {t("auth.panelTitle")}
            </h2>
            <p className="text-base leading-7 text-forest-foreground/85">
              {t("auth.panelBody")}
            </p>
            <ul className="space-y-3">
              {PANEL_POINTS.map((point) => (
                <li
                  key={point.textKey}
                  className="flex items-start gap-3 text-sm leading-6 text-forest-foreground/90"
                >
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-forest-foreground/12">
                    <point.icon aria-hidden className="size-4" strokeWidth={2.25} />
                  </span>
                  <span>{t(point.textKey)}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-sm text-forest-foreground/75">{t("auth.panelFoot")}</p>
        </div>
      </aside>

      <main
        id="main"
        className="relative flex min-h-dvh flex-col bg-background"
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-90"
          style={{
            background:
              "radial-gradient(ellipse 80% 50% at 100% 0%, color-mix(in srgb, var(--theme-sage) 55%, transparent), transparent 60%), radial-gradient(ellipse 55% 40% at 0% 100%, color-mix(in srgb, var(--theme-forest) 8%, transparent), transparent 55%)",
          }}
        />

        <div className="relative border-b border-border lg:hidden">
          <div className="relative h-32 overflow-hidden sm:h-44">
            <Image
              src="/marketing/auth-society-panel.jpg"
              alt=""
              fill
              priority
              sizes="100vw"
              className="object-cover object-[center_35%]"
            />
            <div
              aria-hidden
              className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent"
            />
          </div>
          <div className="relative -mt-8 px-4 pb-2 sm:-mt-10 sm:px-6">
            <Logo href="/" />
          </div>
        </div>

        <div className="relative flex flex-1 flex-col justify-center px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-12">
          <div
            className={`motion-rise mx-auto w-full ${wide ? "max-w-xl" : "max-w-md"}`}
          >
            <div className="form-section gap-5 sm:gap-6">
              <div className="space-y-2">
                <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[1.65rem]">
                  {t(keys.title)}
                </h1>
                <p className="text-sm leading-6 text-muted-foreground">
                  {t(keys.description)}
                </p>
              </div>
              <div className="space-y-6">{children}</div>
              {footer ? (
                <div className="text-sm text-muted-foreground">{footer}</div>
              ) : (
                <p className="text-sm text-muted-foreground">
                  <Link
                    href="/"
                    className="font-medium text-foreground underline-offset-4 hover:underline"
                  >
                    {t("auth.backHome")}
                  </Link>
                </p>
              )}
            </div>

            <p className="mt-8 hidden text-sm leading-7 text-muted-foreground lg:block">
              {t("auth.panelBody")}
            </p>

            <ul className="mt-6 space-y-3 lg:hidden">
              {PANEL_POINTS.map((point) => (
                <li
                  key={`mobile-${point.textKey}`}
                  className="flex items-start gap-3 text-sm text-muted-foreground"
                >
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                    <point.icon
                      aria-hidden
                      className="size-4"
                      strokeWidth={2.25}
                    />
                  </span>
                  <span className="leading-6">{t(point.textKey)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}

export function SignInFooter() {
  const { t } = useI18n();
  return (
    <p>
      {t("auth.needAccount")}{" "}
      <Link
        href="/sign-up"
        className="font-medium text-foreground underline-offset-4 hover:underline"
      >
        {t("auth.getStarted")}
      </Link>
    </p>
  );
}

export function SignUpFooter() {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      <p>
        {t("auth.agreeBefore")}{" "}
        <Link
          href="/terms"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          {t("auth.terms")}
        </Link>
        ,{" "}
        <Link
          href="/privacy-policy"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          {t("auth.privacy")}
        </Link>
        ,{" "}
        <Link
          href="/acceptable-use"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          {t("auth.acceptable")}
        </Link>
        .
      </p>
      <p>
        {t("auth.already")}{" "}
        <Link
          href="/sign-in"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          {t("auth.signIn")}
        </Link>
      </p>
    </div>
  );
}

export function ResetFooter() {
  const { t } = useI18n();
  return (
    <p>
      {t("auth.remembered")}{" "}
      <Link
        href="/sign-in"
        className="font-medium text-foreground underline-offset-4 hover:underline"
      >
        {t("auth.backToSignIn")}
      </Link>
    </p>
  );
}

export function AdminFooter() {
  const { t } = useI18n();
  return (
    <div className="space-y-2">
      <p>{t("auth.adminResetNote")}</p>
      <p>
        {t("auth.notOwner")}{" "}
        <Link
          href="/sign-in"
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          {t("auth.publicSignIn")}
        </Link>
      </p>
    </div>
  );
}
