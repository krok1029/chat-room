import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function Loading() {
  return (
    <main className="min-h-dvh px-4 py-6 md:px-8">
      <section className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-5xl flex-col gap-4">
        <Card className="bg-card/90">
          <CardHeader>
            <CardTitle className="text-2xl">正在載入聊天室...</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="h-4 w-32 animate-pulse rounded bg-muted" />
              <div className="h-24 animate-pulse rounded-xl bg-muted/70" />
              <div className="h-24 animate-pulse rounded-xl bg-muted/70" />
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
