import type { Metadata } from "next";
import { ProfileForm } from "@/components/profile/profile-form";

export const metadata: Metadata = {
  title: "پروفایل و تنظیمات | Fundbox",
  description: "اطلاعات شخصی، شناسه‌ها، واحد نمایش پول، رمز عبور و پوسته Fundbox.",
};

export default function ProfilePage() {
  return (
    <div className="space-y-4 pt-2">
      <h1 className="text-2xl font-extrabold tracking-tight">پروفایل</h1>
      <ProfileForm />
    </div>
  );
}
