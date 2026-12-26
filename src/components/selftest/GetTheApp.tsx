import { useEffect, useState } from "react";
import { Monitor, Smartphone, Apple, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

type Device = "android" | "iphone" | "windows";
type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

const steps: Record<Device, string[]> = {
  android: ["Open this site in Chrome.", "Tap the ⋮ menu (top right).", "Tap “Add to Home screen” or “Install app”."],
  iphone: ["Open this site in Safari.", "Tap the Share button (square with arrow).", "Tap “Add to Home Screen”, then “Add”."],
  windows: ["Open this site in Chrome or Edge.", "Click the install icon in the address bar (or menu → “Install SelfTest”).", "SelfTest opens in its own window and appears in the Start menu."],
};
const devices: { id: Device; label: string; Icon: typeof Monitor }[] = [
  { id: "android", label: "Android", Icon: Smartphone },
  { id: "iphone", label: "iPhone", Icon: Apple },
  { id: "windows", label: "Windows", Icon: Monitor },
];

export function GetTheApp() {
  const [device, setDevice] = useState<Device>("android");
  const [prompt, setPrompt] = useState<PromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    setInstalled(window.matchMedia("(display-mode: standalone)").matches);
    const ua = navigator.userAgent;
    setDevice(/iPhone|iPad/.test(ua) ? "iphone" : /Android/.test(ua) ? "android" : "windows");
    const onPrompt = (e: Event) => { e.preventDefault(); setPrompt(e as PromptEvent); };
    const onInstalled = () => setInstalled(true);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => { window.removeEventListener("beforeinstallprompt", onPrompt); window.removeEventListener("appinstalled", onInstalled); };
  }, []);

  const install = async () => { if (!prompt) return; await prompt.prompt(); setPrompt(null); };

  return (
    <section aria-label="Get the app" className="w-full rounded-[2rem] border border-white/70 bg-white/95 p-6 text-slate-900 shadow-2xl shadow-indigo-950/20 backdrop-blur-2xl sm:p-8 dark:border-white/15 dark:bg-slate-950/90 dark:text-white">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent-foreground">Get the app</p>
      <h2 className="mt-2 text-2xl font-extrabold tracking-tight">Install SelfTest on your device</h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">Choose Android, iPhone or Windows to see the right steps. You can switch devices at any time.</p>
      {installed ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-primary"><CheckCircle2 className="h-4 w-4" /> SelfTest is installed on this device.</p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2" role="tablist">
            {devices.map(({ id, label, Icon }) => (
              <button key={id} role="tab" aria-selected={device === id} onClick={() => setDevice(id)}
                className={`flex min-h-[82px] flex-col items-center justify-center gap-2 rounded-2xl border-2 p-3 text-sm font-semibold transition ${device === id ? "border-teal-700 bg-emerald-100 text-slate-900 shadow-sm dark:border-teal-300 dark:bg-emerald-400/15 dark:text-white" : "border-slate-200 bg-white/80 text-slate-700 hover:border-indigo-400 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"}`}>
                <Icon className="h-5 w-5" />{label}
              </button>
            ))}
          </div>
          <ol className="mt-5 list-decimal space-y-2 rounded-2xl bg-slate-100/80 p-5 pl-10 text-sm leading-6 text-slate-700 dark:bg-white/5 dark:text-slate-200">
            {steps[device].map((s) => <li key={s}>{s}</li>)}
          </ol>
          {prompt && device !== "iphone" && <Button className="mt-4" onClick={install}>Install app</Button>}
        </>
      )}
    </section>
  );
}
