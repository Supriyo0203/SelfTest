import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Sparkles, Globe, BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Section } from "@/components/selftest/AppHeader";
import { addExam, generateQuestions, worldTopics, type Difficulty } from "@/lib/quiz-generator";
import { toast } from "sonner";

export function QuizMaker({ teacherTopics }: { teacherTopics: string[] }) {
  const nav = useNavigate();
  const [src, setSrc] = useState("teacher");
  const [tTopic, setTTopic] = useState(teacherTopics[0] ?? "");
  const [wTopic, setWTopic] = useState("");
  const [level, setLevel] = useState<Difficulty | "mixed">("mixed");
  const [count, setCount] = useState("10");
  const go = () => {
    const topic = (src === "teacher" ? tTopic : wTopic).trim();
    if (!topic) { toast.error("Pick a topic"); return; }
    const n = Number(count);
    const exam = addExam({ title: `${topic} — AI Quiz`, type: "QUIZ", scheduledAt: new Date().toISOString(), duration: Math.max(5, n), marks: 4, negative: 1, selfPractice: true, camera: false, questions: generateQuestions(topic, level, n) });
    nav({ to: "/exam/$examId", params: { examId: exam.id } });
  };
  return (
    <Section title="Quiz zone" desc="Make your own practice quiz with AI — from your teacher's topics or any topic in the world.">
      <Tabs value={src} onValueChange={setSrc}>
        <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="teacher"><BookOpen className="mr-1 h-4 w-4" />My teacher's topics</TabsTrigger><TabsTrigger value="world"><Globe className="mr-1 h-4 w-4" />Any topic</TabsTrigger></TabsList>
        <TabsContent value="teacher" className="pt-3">
          <div className="flex flex-wrap gap-2">{teacherTopics.map((t) => <button key={t} onClick={() => setTTopic(t)} className={`rounded-full border px-3 py-1 text-sm ${tTopic === t ? "border-primary bg-secondary font-semibold text-primary" : ""}`}>{t}</button>)}</div>
        </TabsContent>
        <TabsContent value="world" className="space-y-2 pt-3">
          <Input placeholder="Type any topic, e.g. World History, Python, Chemistry…" value={wTopic} onChange={(e) => setWTopic(e.target.value)} />
          <div className="flex flex-wrap gap-1.5">{worldTopics.map((t) => <button key={t} onClick={() => setWTopic(t)} className="rounded-full bg-muted px-2.5 py-0.5 text-xs hover:bg-secondary">{t}</button>)}</div>
        </TabsContent>
      </Tabs>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div className="space-y-1.5"><Label>Hard level</Label>
          <Select value={level} onValueChange={(v) => setLevel(v as Difficulty | "mixed")}><SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="easy">Easy</SelectItem><SelectItem value="medium">Medium</SelectItem><SelectItem value="hard">Hard</SelectItem><SelectItem value="mixed">Mixed</SelectItem></SelectContent></Select></div>
        <div className="space-y-1.5"><Label>How many questions</Label>
          <Select value={count} onValueChange={setCount}><SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{["5", "10", "15", "20", "30"].map((c) => <SelectItem key={c} value={c}>{c} questions</SelectItem>)}</SelectContent></Select></div>
        <Button variant="hero" className="col-span-2 sm:col-span-1" onClick={go}><Sparkles className="h-4 w-4" />Generate & start</Button>
      </div>
    </Section>
  );
}
