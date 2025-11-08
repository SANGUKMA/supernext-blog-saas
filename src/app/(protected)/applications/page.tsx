'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

type ApplicationStatus = 'pending' | 'selected' | 'rejected';

type ApplicationRecord = {
  id: string;
  status: string;
  motivation: string | null;
  planned_visit_date: string | null;
  created_at: string;
  campaign: {
    id: string;
    title: string;
    description: string | null;
    status: string | null;
  } | null;
};

const statusFilters: Array<{ label: string; value: 'all' | ApplicationStatus }> = [
  { label: '전체', value: 'all' },
  { label: '대기중', value: 'pending' },
  { label: '선정됨', value: 'selected' },
  { label: '거절됨', value: 'rejected' },
];

const statusLabelMap: Record<ApplicationStatus, string> = {
  pending: '대기중',
  selected: '선정됨',
  rejected: '거절됨',
};

const statusBadgeClassMap: Record<ApplicationStatus, string> = {
  pending: 'bg-amber-100 text-amber-700 border-amber-300',
  selected: 'bg-emerald-100 text-emerald-700 border-emerald-300',
  rejected: 'bg-rose-100 text-rose-700 border-rose-300',
};

const normalizeStatus = (status: string | null | undefined): ApplicationStatus => {
  if (!status) {
    return 'pending';
  }

  switch (status) {
    case 'selected':
      return 'selected';
    case 'rejected':
      return 'rejected';
    case 'pending':
    case 'submitted':
    default:
      return 'pending';
  }
};

const formatDate = (input: string | null | undefined) => {
  if (!input) {
    return '-';
  }

  const date = new Date(input);
  if (Number.isNaN(date.valueOf())) {
    return '-';
  }

  return date.toLocaleDateString('ko-KR');
};

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<'all' | ApplicationStatus>('all');
  const [expandedMotivations, setExpandedMotivations] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const fetchApplications = async () => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch('/api/applications');

        if (response.status === 401) {
          throw new Error('로그인이 필요합니다.');
        }

        if (response.status === 403) {
          throw new Error('인플루언서만 이용할 수 있습니다.');
        }

        if (!response.ok) {
          throw new Error('지원 내역을 불러오지 못했습니다.');
        }

        const data = (await response.json()) as ApplicationRecord[];

        if (active) {
          setApplications(data);
        }
      } catch (err) {
        if (active) {
          setApplications([]);
          setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.');
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    fetchApplications();

    return () => {
      active = false;
    };
  }, []);

  const filteredApplications = useMemo(() => {
    if (selectedStatus === 'all') {
      return applications;
    }

    return applications.filter((application) => normalizeStatus(application.status) === selectedStatus);
  }, [applications, selectedStatus]);

  const toggleMotivation = (id: string) => {
    setExpandedMotivations((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-4">
          <h1 className="text-lg font-semibold text-slate-800">내 지원 목록</h1>
          <Link href="/" className="text-sm text-primary hover:underline">
            홈으로 돌아가기
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-6 py-10">
        <section className="mb-6 flex flex-wrap gap-2">
          {statusFilters.map((filter) => (
            <Button
              key={filter.value}
              type="button"
              variant={selectedStatus === filter.value ? 'default' : 'outline'}
              onClick={() => setSelectedStatus(filter.value)}
            >
              {filter.label}
            </Button>
          ))}
        </section>

        {isLoading ? (
          <div className="flex items-center justify-center rounded-lg border border-dashed border-slate-200 py-16">
            <span className="text-sm text-slate-500">지원 내역을 불러오는 중입니다...</span>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-rose-200 bg-rose-50 py-16 text-center">
            <p className="text-base font-semibold text-rose-600">오류가 발생했습니다.</p>
            <p className="text-sm text-rose-500">{error}</p>
            <Button variant="outline" onClick={() => window.location.reload()}>
              다시 시도하기
            </Button>
          </div>
        ) : filteredApplications.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-slate-200 bg-white py-16 text-center">
            <p className="text-base font-semibold text-slate-600">아직 지원한 체험단이 없습니다.</p>
            <Button onClick={() => (window.location.href = '/')}>체험단 둘러보기</Button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredApplications.map((application) => {
              const status = normalizeStatus(application.status);
              const isExpanded = expandedMotivations[application.id] ?? false;
              const motivation = application.motivation ?? '지원 동기가 입력되지 않았습니다.';
              const shouldTruncate = motivation.length > 120;

              return (
                <Card key={application.id} className="flex h-full flex-col border border-slate-200 bg-white">
                  <CardHeader className="space-y-2">
                    <CardTitle className="text-xl text-slate-900">
                      {application.campaign ? (
                        <Link href={`/campaigns/${application.campaign.id}`} className="hover:underline">
                          {application.campaign.title}
                        </Link>
                      ) : (
                        '삭제된 체험단'
                      )}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-2 text-sm">
                      <Badge className={statusBadgeClassMap[status]}>{statusLabelMap[status]}</Badge>
                      <span className="text-slate-500">
                        지원일: {formatDate(application.created_at)}
                      </span>
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="flex flex-1 flex-col gap-4 text-sm text-slate-600">
                    <div className="space-y-1">
                      <h3 className="font-medium text-slate-800">방문 예정일</h3>
                      <p>{formatDate(application.planned_visit_date)}</p>
                    </div>

                    <div className="space-y-1">
                      <h3 className="font-medium text-slate-800">지원 동기 / 각오</h3>
                      <p className={shouldTruncate && !isExpanded ? 'line-clamp-3' : ''}>{motivation}</p>
                      {shouldTruncate && (
                        <Button
                          variant="link"
                          size="sm"
                          className="px-0 text-primary"
                          onClick={() => toggleMotivation(application.id)}
                        >
                          {isExpanded ? '접기' : '더보기'}
                        </Button>
                      )}
                    </div>

                    {application.campaign?.description && (
                      <div className="space-y-1 text-xs text-slate-500">
                        <h4 className="font-medium text-slate-600">캠페인 메모</h4>
                        <p className="line-clamp-2">{application.campaign.description}</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

