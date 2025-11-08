'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';

type ApplicationStatus = 'pending' | 'selected' | 'rejected' | 'submitted';

type ApplicationRecord = {
  id: string;
  status: ApplicationStatus;
  motivation: string | null;
  planned_visit_date: string | null;
  created_at: string;
  influencer: {
    id: string;
    name: string | null;
  } | null;
};

type CampaignDetail = {
  id: string;
  title: string;
};

const statusLabelMap: Record<ApplicationStatus, string> = {
  pending: '대기중',
  submitted: '대기중',
  selected: '선정됨',
  rejected: '거절됨',
};

const statusBadgeClassMap: Record<ApplicationStatus, string> = {
  pending: 'bg-amber-100 text-amber-700 border-amber-300',
  submitted: 'bg-amber-100 text-amber-700 border-amber-300',
  selected: 'bg-emerald-100 text-emerald-700 border-emerald-300',
  rejected: 'bg-rose-100 text-rose-700 border-rose-300',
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

const normalizeStatus = (status: ApplicationStatus) => {
  if (status === 'submitted') {
    return 'pending';
  }
  return status;
};

export default function CampaignApplicationsPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const campaignId = params?.id ?? '';
  const { toast } = useToast();

  const [campaign, setCampaign] = useState<CampaignDetail | null>(null);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<{
    id: string;
    status: 'selected' | 'rejected';
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchApplications = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const [campaignResponse, applicationsResponse] = await Promise.all([
        fetch(`/api/campaigns/${campaignId}`),
        fetch(`/api/campaigns/${campaignId}/applications`),
      ]);

      if (campaignResponse.status === 404) {
        throw new Error('체험단을 찾을 수 없습니다.');
      }

      if (!campaignResponse.ok) {
        throw new Error('체험단 정보를 불러오지 못했습니다.');
      }

      if (applicationsResponse.status === 401) {
        throw new Error('로그인이 필요합니다.');
      }

      if (applicationsResponse.status === 403) {
        throw new Error('접근 권한이 없습니다.');
      }

      if (!applicationsResponse.ok) {
        throw new Error('지원자 목록을 불러오지 못했습니다.');
      }

      const campaignData = (await campaignResponse.json()) as CampaignDetail;
      const applicationData = (await applicationsResponse.json()) as ApplicationRecord[];

      setCampaign(campaignData);
      setApplications(applicationData);
    } catch (err) {
      setApplications([]);
      setError(err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!campaignId) {
      setError('체험단 정보가 올바르지 않습니다.');
      setIsLoading(false);
      return;
    }

    fetchApplications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [campaignId]);

  const handleToggleMotivation = (id: string) => {
    setExpandedRows((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const openDialog = (id: string, status: 'selected' | 'rejected') => {
    setPendingAction({ id, status });
    setIsDialogOpen(true);
  };

  const handleConfirmAction = async () => {
    if (!pendingAction) {
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/applications/${pendingAction.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: pendingAction.status }),
      });

      if (response.status === 401) {
        throw new Error('로그인이 필요합니다.');
      }

      if (response.status === 403) {
        throw new Error('권한이 없습니다.');
      }

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        throw new Error(payload?.error ?? '상태 변경에 실패했습니다.');
      }

      toast({
        title: '상태가 변경되었습니다.',
      });

      setIsDialogOpen(false);
      setPendingAction(null);
      await fetchApplications();
    } catch (err) {
      toast({
        title: '오류가 발생했습니다.',
        description: err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStatusBadge = (status: ApplicationStatus) => {
    const normalized = normalizeStatus(status);

    return (
      <Badge className={statusBadgeClassMap[status]}>
        {statusLabelMap[normalized]}
      </Badge>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-6 py-4">
          <h1 className="text-lg font-semibold text-slate-800">
            {campaign ? `${campaign.title} 지원자 목록` : '지원자 목록'}
          </h1>
          <div className="flex items-center gap-3">
            <Button variant="outline" onClick={() => router.back()}>
              뒤로 가기
            </Button>
            <Link href="/campaigns/manage" className="text-sm text-primary hover:underline">
              내 체험단 관리
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-6 py-10">
        <Card className="border border-slate-200 bg-white">
          <CardHeader>
            <CardTitle className="text-lg text-slate-800">지원자 목록</CardTitle>
          </CardHeader>

          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-16 text-sm text-slate-500">
                지원자 정보를 불러오는 중입니다...
              </div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                <p className="text-base font-semibold text-rose-600">오류가 발생했습니다.</p>
                <p className="text-sm text-rose-500">{error}</p>
                <Button variant="outline" onClick={() => fetchApplications()}>
                  다시 시도하기
                </Button>
              </div>
            ) : applications.length === 0 ? (
              <div className="flex items-center justify-center py-16 text-sm text-slate-500">
                아직 지원자가 없습니다.
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-48">인플루언서</TableHead>
                    <TableHead className="w-32">지원일</TableHead>
                    <TableHead className="w-32">방문 예정일</TableHead>
                    <TableHead>지원 동기</TableHead>
                    <TableHead className="w-24 text-center">상태</TableHead>
                    <TableHead className="w-36 text-right">액션</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {applications.map((application) => {
                    const status = normalizeStatus(application.status);
                    const isExpanded = expandedRows[application.id] ?? false;
                    const motivation = application.motivation ?? '지원 동기가 입력되지 않았습니다.';
                    const shouldTruncate = motivation.length > 120;

                    return (
                      <TableRow key={application.id}>
                        <TableCell className="font-medium text-slate-800">
                          {application.influencer?.name ?? '알 수 없음'}
                        </TableCell>
                        <TableCell className="text-sm text-slate-500">
                          {formatDate(application.created_at)}
                        </TableCell>
                        <TableCell className="text-sm text-slate-500">
                          {formatDate(application.planned_visit_date)}
                        </TableCell>
                        <TableCell className="text-sm text-slate-600">
                          <p className={shouldTruncate && !isExpanded ? 'line-clamp-2' : ''}>{motivation}</p>
                          {shouldTruncate && (
                            <Button
                              variant="link"
                              size="sm"
                              className="px-0 text-primary"
                              onClick={() => handleToggleMotivation(application.id)}
                            >
                              {isExpanded ? '접기' : '더보기'}
                            </Button>
                          )}
                        </TableCell>
                        <TableCell className="text-center">
                          {renderStatusBadge(application.status)}
                        </TableCell>
                        <TableCell className="space-x-2 text-right">
                          {status === 'pending' && (
                            <>
                              <Button
                                size="sm"
                                className="bg-emerald-600 hover:bg-emerald-700"
                                onClick={() => openDialog(application.id, 'selected')}
                              >
                                선정
                              </Button>
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => openDialog(application.id, 'rejected')}
                              >
                                거절
                              </Button>
                            </>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>

      <AlertDialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>지원자 상태 변경</AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction?.status === 'selected'
                ? '선정 처리하시겠습니까?'
                : '거절 처리하시겠습니까?'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isSubmitting}>취소</AlertDialogCancel>
            <AlertDialogAction
              disabled={isSubmitting}
              onClick={handleConfirmAction}
              className={
                pendingAction?.status === 'rejected'
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : undefined
              }
            >
              {isSubmitting ? '처리 중...' : '확인'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

