"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { LogOut, Search } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getSupabaseBrowserClient } from "@/lib/supabase/browser-client";
import { useCurrentUser } from "@/features/auth/hooks/useCurrentUser";
import { CreateCampaignDialog } from "@/components/create-campaign-dialog";

type CampaignSummary = {
  id: string;
  title: string;
  categories: string[];
  capacity: number;
  recruitmentStart: string;
  recruitmentEnd: string;
  benefits: string;
};

const categoryFilters = [
  { label: "전체", value: "all" },
  { label: "식음료", value: "food" },
  { label: "뷰티/패션", value: "beauty" },
  { label: "IT/전자", value: "it" },
  { label: "라이프스타일", value: "lifestyle" },
] as const;

const categoryLabelMap: Record<string, string> = {
  food: "식음료",
  beauty: "뷰티/패션",
  it: "IT/전자",
  lifestyle: "라이프스타일",
  etc: "기타",
};

export default function HomePage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading, refresh } = useCurrentUser();

  const [campaigns, setCampaigns] = useState<CampaignSummary[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<(typeof categoryFilters)[number]["value"]>("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [isFetching, setIsFetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);

  const handleSignOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    await refresh();
    router.replace("/");
  }, [refresh, router]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500);

    return () => window.clearTimeout(timer);
  }, [searchTerm]);

  useEffect(() => {
    let active = true;

    const fetchCampaigns = async () => {
      setIsFetching(true);
      setError(null);

      try {
        const params = new URLSearchParams();

        if (debouncedSearchTerm.trim().length > 0) {
          params.append("search", debouncedSearchTerm.trim());
        }

        if (selectedCategory !== "all") {
          params.append("category", selectedCategory);
        }

        const queryString = params.toString();
        const url = queryString.length > 0 ? `/api/campaigns?${queryString}` : "/api/campaigns";

        const response = await fetch(url);

        if (!response.ok) {
          throw new Error("체험단 데이터를 불러오지 못했습니다.");
        }

        const data = (await response.json()) as CampaignSummary[];

        if (active) {
          setCampaigns(data);
        }
      } catch (err) {
        console.error(err);
        if (active) {
          setError(err instanceof Error ? err.message : "알 수 없는 오류가 발생했습니다.");
          setCampaigns([]);
        }
      } finally {
        if (active) {
          setIsFetching(false);
        }
      }
    };

    fetchCampaigns();

    return () => {
      active = false;
    };
  }, [debouncedSearchTerm, selectedCategory]);

  const userRole = useMemo(() => {
    if (!user) return null;
    const role = (user.appMetadata?.role ?? user.userMetadata?.role) as string | undefined;
    return role === "advertiser" || role === "influencer" ? role : null;
  }, [user]);

  const filteredCampaigns = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return campaigns.filter((campaign) => {
      const matchesCategory =
        selectedCategory === "all" ||
        campaign.categories.includes(selectedCategory) ||
        campaign.categories.some((category) => categoryLabelMap[category] === categoryLabelMap[selectedCategory]);

      const matchesSearch =
        normalizedSearch.length === 0 ||
        campaign.title.toLowerCase().includes(normalizedSearch) ||
        campaign.benefits.toLowerCase().includes(normalizedSearch);

      return matchesCategory && matchesSearch;
    });
  }, [campaigns, searchTerm, selectedCategory]);

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b bg-white/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="rounded-md bg-primary px-2 py-1 text-white">SuperNext</span>
            <span className="text-slate-700">체험단 매칭</span>
          </Link>
          <div className="flex items-center gap-3">
            {isLoading ? (
              <span className="text-sm text-slate-500">세션 확인 중...</span>
            ) : isAuthenticated && user ? (
              <div className="flex items-center gap-3 text-sm text-slate-600">
                <span className="hidden truncate md:inline">{user.email ?? "알 수 없는 사용자"}</span>
                {userRole === "advertiser" && (
                  <Button variant="outline" onClick={() => setIsCreateDialogOpen(true)}>
                    체험단 등록
                  </Button>
                )}
                <Button variant="ghost" onClick={() => router.push("/dashboard")}>
                  대시보드
                </Button>
                <Button variant="secondary" onClick={handleSignOut} className="flex items-center gap-1">
                  <LogOut className="h-4 w-4" />
                  로그아웃
                </Button>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm">
                <Button variant="ghost" onClick={() => router.push("/login")}>
                  로그인
                </Button>
                <Button onClick={() => router.push("/signup")}>회원가입</Button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-6 py-12">
        <section className="mb-10 space-y-6">
          <div className="space-y-2">
            <h1 className="text-3xl font-semibold text-slate-900">모집 중인 체험단을 만나보세요</h1>
            <p className="text-sm text-slate-500">
              카테고리 필터와 검색을 통해 원하는 체험단을 빠르게 찾아보세요.
            </p>
          </div>

          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="체험단 이름 또는 혜택으로 검색하세요"
                className="pl-9"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {categoryFilters.map((category) => (
                <Button
                  key={category.value}
                  type="button"
                  variant={selectedCategory === category.value ? "default" : "outline"}
                  onClick={() => setSelectedCategory(category.value)}
                >
                  {category.label}
                </Button>
              ))}
            </div>
          </div>
        </section>

        <section>
          {isFetching ? (
            <div className="flex items-center justify-center rounded-lg border border-dashed border-slate-200 py-16">
              <span className="text-sm text-slate-500">체험단을 불러오는 중입니다...</span>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-red-200 bg-red-50 py-16 text-center">
              <span className="text-base font-medium text-red-600">오류가 발생했습니다.</span>
              <p className="mt-1 text-sm text-red-500">{error}</p>
            </div>
          ) : filteredCampaigns.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 py-16 text-center">
              <span className="text-base font-medium text-slate-600">현재 조건에 맞는 체험단이 없습니다.</span>
              <p className="mt-1 text-sm text-slate-500">다른 카테고리나 검색어로 다시 시도해보세요.</p>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredCampaigns.map((campaign) => {
                const startDate = new Date(campaign.recruitmentStart).toLocaleDateString();
                const endDate = new Date(campaign.recruitmentEnd).toLocaleDateString();
                const categoryLabel =
                  campaign.categories.length > 0
                    ? categoryLabelMap[campaign.categories[0]] ?? campaign.categories[0]
                    : "미분류";

                return (
                  <Card
                    key={campaign.id}
                    className="flex h-full flex-col transition hover:border-primary/50 hover:shadow-lg"
                  >
                    <CardHeader>
                      <CardTitle className="line-clamp-2 text-lg">{campaign.title}</CardTitle>
                      <CardDescription className="text-sm text-primary">{categoryLabel}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 space-y-3 text-sm text-slate-600">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-slate-700">모집 인원</span>
                        <span>{campaign.capacity}명</span>
                      </div>
                      <div className="flex flex-col gap-1">
                        <span className="font-medium text-slate-700">모집 기간</span>
                        <span className="text-xs text-slate-500">
                          {startDate} ~ {endDate}
                        </span>
                      </div>
                      <div>
                        <span className="font-medium text-slate-700">혜택 요약</span>
                        <p className="mt-1 line-clamp-2 text-sm text-slate-500">{campaign.benefits}</p>
                      </div>
                    </CardContent>
                    <CardFooter>
                      <Button
                        className="w-full"
                        variant="secondary"
                        onClick={() => router.push(`/campaigns/${campaign.id}`)}
                      >
                        자세히 보기
                      </Button>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <CreateCampaignDialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen} />
    </div>
  );
}
