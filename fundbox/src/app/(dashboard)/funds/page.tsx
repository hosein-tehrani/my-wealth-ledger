import type { Metadata } from "next";
import { Card, CardMeta } from "@/components/ui/card";
import { EmptyBoxIllustration } from "@/components/illustrations";

export const metadata: Metadata = {
  title: "صندوق‌ها | Fundbox",
  description: "صندوق‌های مشترک، سهم تو و پیشرفت به سمت هدف.",
};

export default function FundsPage() {
  return (
    <div className="space-y-4 pt-2">
      <h1 className="text-2xl font-extrabold tracking-tight">صندوق‌ها</h1>
      <Card className="text-center">
        <EmptyBoxIllustration className="mx-auto h-24 w-auto" />
        <p className="mt-3 text-sm font-semibold">هنوز صندوقی نداری.</p>
        <CardMeta className="mt-1">
          صندوق‌ها در فاز ۶ به بعد ساخته می‌شوند؛ مدل داده و قواعد مالی آن‌ها همین حالا آماده است.
        </CardMeta>
      </Card>
    </div>
  );
}
