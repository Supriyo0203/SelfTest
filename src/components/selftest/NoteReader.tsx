import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Share2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import type { Material } from "@/lib/mock-data";

export function NoteReader({ note, studentId, onClose }: { note: Material | null; studentId: string; onClose: () => void }) {
  const [blurred, setBlurred] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const locked = !!note?.antiScreenshot;

  useEffect(() => {
    if (!note || !locked) return;
    const blur = () => setBlurred(true);
    const focus = () => setBlurred(false);
    const keys = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && ["p", "s", "c"].includes(e.key.toLowerCase())) { e.preventDefault(); toast.error("This note is protected"); }
      if (e.key === "PrintScreen") { setBlurred(true); toast.error("Screenshots are blocked on this note"); }
    };
    const t = setInterval(() => setNow(new Date()), 1000);
    window.addEventListener("blur", blur); window.addEventListener("focus", focus); window.addEventListener("keydown", keys);
    return () => { clearInterval(t); window.removeEventListener("blur", blur); window.removeEventListener("focus", focus); window.removeEventListener("keydown", keys); };
  }, [note, locked]);

  const stamp = `${studentId} · ${now.toLocaleString()}`;
  return (
    <Dialog open={!!note} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">{note?.title}
            {locked && <Badge variant="success"><ShieldCheck className="mr-1 h-3 w-3" />Protected</Badge>}
          </DialogTitle>
        </DialogHeader>
        <div onContextMenu={(e) => locked && e.preventDefault()}
          className={`relative max-h-[55vh] overflow-auto rounded-xl border bg-background p-6 ${locked ? "select-none" : ""}`}>
          <div className={`whitespace-pre-line text-sm leading-relaxed transition ${blurred ? "blur-md" : ""}`}>{note?.content}</div>
          {locked && (
            <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
              <div className="absolute -inset-1/2 grid rotate-[-30deg] grid-cols-3 gap-x-10 gap-y-14 opacity-[0.12]">
                {Array.from({ length: 48 }).map((_, i) => <span key={i} className="whitespace-nowrap font-mono text-xs text-primary">{stamp}</span>)}
              </div>
            </div>
          )}
          {blurred && <div className="absolute inset-0 grid place-items-center text-sm font-medium text-muted-foreground">Content hidden while the window is not in focus</div>}
        </div>
        <div className="flex justify-end gap-2">
          {note?.share && <Button variant="outline" onClick={() => toast.success("Share link copied")}><Share2 className="h-4 w-4" />Share</Button>}
          {note?.download && <Button onClick={() => toast.success("Download started")}><Download className="h-4 w-4" />Download</Button>}
          {!note?.share && !note?.download && <p className="text-xs text-muted-foreground">Your teacher has disabled download and sharing for this note.</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}
