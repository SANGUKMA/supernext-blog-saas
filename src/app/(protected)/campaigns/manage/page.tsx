'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CreateCampaignDialog } from '@/components/create-campaign-dialog';

type CampaignStatus = 'recruiting' | 'closed' | 'selected';

type CampaignRecord = {
  id: string;
  title: string;
  description: string | null;
  status: CampaignStatus;
  capacity: number;
  recruitment_start: string | null;
  recruitment_end: string | null;
  applications: {
    count: number | null;
  }[] | null;
};

const statusLabelMap: Record<CampaignStatus, string> = {
  recruiting: '모집중',
  closed: '모집 종료',
  selected: '선정 완료',
};

const statusBadgeClassMap: Record<CampaignStatus, string> = {
  recruiting: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  closed: 'bg-slate-100 text-slate-700 border-slate-200',
  selected: 'bg-indigo-100 text-indigo-700 border-indigo-200',
};

export default function CampaignManagePage() {
  const router = useRouter();
  const [campaigns, setCampaigns] = useState<CampaignRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    let active = true;

    const fetchCampaigns = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch('/api/campaigns/my');

        if (response.status === 401) {
          throw new Error('로그인이 필요합니다.');
        }

        if (response.status === 403) {
          throw new Error('광고주 전용 페이지입니다.');
        }

        if (!response.ok) {
          throw new Error('체험단 목록을 불러오지 못했습니다.');
        }

        const data = (await response.json()) as CampaignRecord[];

        if (active) {
          setCampaigns(data);
        }
      } catch (err) {
        if (active) {
          setCampaigns([]);
          setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.');
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    fetchCampaigns();

    return () => {
      active = false;
    };
  }, []);

  const campaignsWithCounts = useMemo(() => {
    return campaigns.map((campaign) => {
      const rawCount = Array.isArray(campaign.applications)
        ? campaign.applications[0]?.count
        : (campaign.applications as unknown as { count?: number | null } | null)?.count;
      const totalApplications = rawCount ?? 0;
      return {
        ...campaign,
        totalApplications,
      };
    });
  }, [campaigns]);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-4">
          <h1 className="text-lg font-semibold text-slate-800">내 체험단 관리</h1>
          <Link href="/" className="text-sm text-primary hover:underline">
            홈으로 돌아가기
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-6 py-10">
        <div className="mb-6 flex justify-end">
          <Button onClick={() => setIsDialogOpen(true)}>새 체험단 등록</Button>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center rounded-lg border border-dashed border-slate-200 py-16">
            <span className="text-sm text-slate-500">체험단을 불러오는 중입니다...</span>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-rose-200 bg-rose-50 py-16 text-center">
            <p className="text-base font-semibold text-rose-600">오류가 발생했습니다.</p>
            <p className="text-sm text-rose-500">{error}</p>
            <Button variant="outline" onClick={() => window.location.reload()}>
              다시 시도하기
            </Button>
          </div>
        ) : campaignsWithCounts.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-slate-200 bg-white py-16 text-center">
            <p className="text-base font-semibold text-slate-600">아직 등록한 체험단이 없습니다.</p>
            <Button onClick={() => setIsDialogOpen(true)}>체험단 등록하기</Button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {campaignsWithCounts.map((campaign) => (
              <Card key={campaign.id} className="flex h-full flex-col border border-slate-200 bg-white">
                <CardHeader className="space-y-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg text-slate-900">{campaign.title}</CardTitle>
                    <Badge className={statusBadgeClassMap[campaign.status]}>
                      {statusLabelMap[campaign.status]}
                    </Badge>
                  </div>
                  <CardDescription className="text-sm text-slate-500 line-clamp-2">
                    {campaign.description ?? '설명 없음'}
                  </CardDescription>
                </CardHeader>

                <CardContent className="flex flex-1 flex-col justify-between gap-4 text-sm text-slate-600">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">모집 인원</span>
                      <span className="font-medium text-slate-800">{campaign.capacity}명</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">지원자 수</span>
                      <span className="font-medium text-slate-800">{campaign.totalApplications}명</span>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    onClick={() => router.push(`/campaigns/${campaign.id}/applications`)}
                  >
                    지원자 보기
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>

      <CreateCampaignDialog open={isDialogOpen} onOpenChange={setIsDialogOpen} />
    </div>
  );
}
'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CreateCampaignDialog } from '@/components/create-campaign-dialog';

export default function CampaignManagePage() {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-4">
          <h1 className="text-lg font-semibold text-slate-800">내 체험단 관리</h1>
          <Link href="/" className="text-sm text-primary hover:underline">
            홈으로 돌아가기
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-col items-center gap-6 px-6 py-12">
        <Card className="w-full max-w-2xl border border-dashed border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-center text-lg text-slate-700">
              아직 등록한 체험단이 없습니다.
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-3 text-sm text-slate-500">
            <p>새로운 체험단을 등록하고 인플루언서들과 함께 캠페인을 진행해보세요.</p>
            <CreateCampaignDialog open={open} onOpenChange={setOpen}>
              <Button onClick={() => setOpen(true)}>체험단 등록하기</Button>
            </CreateCampaignDialog>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

