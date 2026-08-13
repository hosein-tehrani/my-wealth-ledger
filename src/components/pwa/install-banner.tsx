"use client";

import { Share, SquarePlus, Smartphone } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

/**
 * Install prompt (spec §77-§79). Uses the browser's real prompt on supported
 * platforms and shows the manual guide on iOS Safari. Dismissal is a UI
 * preference, so localStorage is acceptable here.
 */
const DISMISS_KEY = "pwa-install-dismissed";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallBanner() {
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [showIosGuide, setShowIosGuide] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(DISMISS_KEY) === "true") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) return; // already installed

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);

    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isSafari = /^((?!chrome|android|crios|fxios).)*safari/i.test(navigator.userAgent);
    if (isIos && isSafari) setShowIosGuide(true);

    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  function dismissForever() {
    localStorage.setItem(DISMISS_KEY, "true");
    setPromptEvent(null);
    setShowIosGuide(false);
  }

  if (promptEvent) {
    return (
      <Card glass className="animate-rise">
        <div className="flex items-start gap-3">
          <Smartphone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
          <div className="flex-1">
            <p className="text-sm font-bold">Fundbox را نصب کن</p>
            <p className="mt-1 text-xs text-muted-foreground">
              دسترسی سریع‌تر و تجربه بهتر روی موبایل.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button
                size="sm"
                onClick={async () => {
                  await promptEvent.prompt();
                  await promptEvent.userChoice;
                  setPromptEvent(null);
                }}
              >
                نصب برنامه
              </Button>
              <Button size="sm" variant="ghost" onClick={dismissForever}>
                دیگر نشان نده
              </Button>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  if (showIosGuide) {
    return (
      <Card glass className="animate-rise">
        <p className="text-sm font-bold">Fundbox را به صفحه اصلی اضافه کن</p>
        <ol className="mt-2 space-y-1.5 text-xs text-muted-foreground">
          <li className="flex items-center gap-2">
            <Share className="size-4 text-primary" aria-hidden />
            ۱. دکمه Share را بزن
          </li>
          <li className="flex items-center gap-2">
            <SquarePlus className="size-4 text-primary" aria-hidden />
            ۲. گزینه Add to Home Screen را انتخاب کن
          </li>
        </ol>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="soft" onClick={() => setShowIosGuide(false)}>
            متوجه شدم
          </Button>
          <Button size="sm" variant="ghost" onClick={dismissForever}>
            دیگر نشان نده
          </Button>
        </div>
      </Card>
    );
  }

  return null;
}
