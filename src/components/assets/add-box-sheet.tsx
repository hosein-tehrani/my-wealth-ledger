"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { api, FundboxApiError } from "@/lib/api-client";
import { COLOR_PALETTE } from "@/lib/assets";

interface CatalogItem {
  assetCode: string;
  assetType: string;
  labelFa: string;
  labelEn: string;
  precision: number;
  defaultColor: string;
}

export function AddBoxSheet({
  open,
  existingAssetCodes,
  onClose,
  onDone,
}: {
  open: boolean;
  existingAssetCodes: string[];
  onClose: () => void;
  onDone: () => void;
}) {
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [selectedAssetCode, setSelectedAssetCode] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [color, setColor] = useState<string>(COLOR_PALETTE[0]);
  const [search, setSearch] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setError(null);
      setSearch("");
      setLoadingCatalog(true);
      api
        .get<CatalogItem[]>("/assets/catalog")
        .then((data) => {
          setCatalog(data);
          const available = data.filter((item) => !existingAssetCodes.includes(item.assetCode));
          if (available.length > 0) {
            setSelectedAssetCode(available[0]!.assetCode);
            setName(available[0]!.labelFa);
            setColor(available[0]!.defaultColor);
          }
        })
        .catch(() => {
          setError("خطا در دریافت لیست دارایی‌ها.");
        })
        .finally(() => {
          setLoadingCatalog(false);
        });
    }
  }, [open, existingAssetCodes]);

  const availableCatalog = catalog.filter(
    (item) =>
      !existingAssetCodes.includes(item.assetCode) &&
      `${item.labelFa} ${item.labelEn} ${item.assetCode}`
        .toLocaleLowerCase("fa")
        .includes(search.trim().toLocaleLowerCase("fa")),
  );
  const totalAvailable = catalog.filter(
    (item) => !existingAssetCodes.includes(item.assetCode),
  ).length;

  function handleSelectAsset(code: string) {
    setSelectedAssetCode(code);
    const item = catalog.find((c) => c.assetCode === code);
    if (item) {
      setName(item.labelFa);
      setColor(item.defaultColor);
    }
  }

  async function submit() {
    if (!selectedAssetCode) return;
    setError(null);
    setSubmitting(true);
    try {
      await api.post("/assets/boxes", {
        assetCode: selectedAssetCode,
        name: name.trim() || undefined,
        color,
      });
      toast.success("باکس جدید با موفقیت اضافه شد.");
      onDone();
      onClose();
    } catch (caught) {
      setError(caught instanceof FundboxApiError ? caught.info.message : "خطا در ساخت باکس جدید.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!open) return null;

  return (
    <Sheet
      open={open}
      onOpenChange={(val) => !val && onClose()}
      title="افزودن باکس جدید"
      description="برای هر دارایی می‌توانی یک باکس اختصاصی بسازی."
      footer={
        <div className="flex gap-2">
          <Button variant="ghost" className="flex-1" onClick={onClose}>
            لغو
          </Button>
          <Button
            className="flex-1"
            loading={submitting}
            onClick={submit}
            disabled={totalAvailable === 0 || !selectedAssetCode}
          >
            ساخت باکس
          </Button>
        </div>
      }
    >
      {loadingCatalog ? (
        <div className="py-8 text-center text-xs text-muted-foreground">
          در حال دریافت اطلاعات...
        </div>
      ) : totalAvailable === 0 ? (
        <div className="py-8 text-center">
          <p className="text-xs font-semibold text-foreground">
            شما برای تمام دارایی‌های پشتیبانی‌شده باکس ساخته‌اید.
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">
            امکان ساخت دو باکس از یک نوع دارایی وجود ندارد.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <Field
            label="جست‌وجوی دارایی"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="مثلاً یورو یا EUR"
          />
          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">نوع دارایی</label>
            <div className="grid grid-cols-2 gap-2">
              {availableCatalog.length === 0 ? (
                <p className="col-span-2 py-6 text-center text-xs text-muted-foreground">
                  دارایی‌ای با این عبارت پیدا نشد.
                </p>
              ) : availableCatalog.map((item) => (
                <button
                  type="button"
                  key={item.assetCode}
                  onClick={() => handleSelectAsset(item.assetCode)}
                  className={`flex flex-col items-start rounded-xl border p-3 text-start transition-all ${
                    selectedAssetCode === item.assetCode
                      ? "border-primary bg-primary/5 ring-1 ring-primary"
                      : "border-border/60 hover:border-border bg-card"
                  }`}
                >
                  <span className="text-xs font-bold text-foreground">{item.labelFa}</span>
                  <span className="text-[10px] text-muted-foreground mt-0.5">
                    {item.labelEn} ({item.assetCode})
                  </span>
                </button>
              ))}
            </div>
          </div>

          <Field
            label="نام باکس"
            value={name}
            onChange={(e) => setName(e.target.value)}
            hint="می‌توانی نام دلخواه برای این باکس انتخاب کنی."
            error={error}
          />

          <div>
            <label className="block text-sm font-medium text-foreground mb-1.5">رنگ باکس</label>
            <div className="flex flex-wrap gap-2">
              {COLOR_PALETTE.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setColor(c)}
                  style={{ backgroundColor: c }}
                  className={`h-7 w-7 rounded-full border-2 transition-transform ${
                    color === c
                      ? "scale-110 border-foreground shadow-md"
                      : "border-transparent opacity-80 hover:opacity-100"
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </Sheet>
  );
}
