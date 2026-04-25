"use client";

import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="min-h-dvh px-4 py-6 md:px-8">
      <section className="mx-auto flex min-h-[calc(100dvh-3rem)] max-w-5xl flex-col gap-4">
        <Card className="bg-card/90">
          <CardHeader>
            <CardTitle className="text-2xl">聊天室載入失敗</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <p className="text-sm text-muted-foreground">
              發生未預期的錯誤。你可以重新載入這個房間，或回首頁再試一次。
            </p>
            <div className="flex gap-2">
              <Button onClick={reset} type="button">
                重新嘗試
              </Button>
              <Button asChild type="button" variant="outline">
                <Link href="/">返回首頁</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
