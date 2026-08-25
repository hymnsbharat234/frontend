"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import ChatScreen from "@/components/chat/ChatScreen";
import { getMe } from "@/lib/auth-api";
import { logout } from "@/lib/auth";

export default function Home() {
  const router = useRouter();

  const [user, setUser] = useState<{
    id: string;
    email: string;
  } | null>(null);

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const currentUser = await getMe();

        setUser(currentUser);
      } catch {
        logout();

        router.push("/login");
      } finally {
        setLoading(false);
      }
    };

    checkAuth();
  }, [router]);

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        Loading...
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return <ChatScreen user={user} />;
}
