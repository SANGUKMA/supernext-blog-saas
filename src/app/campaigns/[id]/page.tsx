'use client';

import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components_ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components_ui/form';
import { Textarea } from '@/components_ui/textarea';
import { Input } from '@/components_ui/input';
import { useCurrentUser } from '@/features/auth/hooks/useCurrentUser';
import { useToast } from '@/hooks/use-toast';

type CampaignDetail = {
  id: string;
  title: string;
  categories: string[];
  recruitmentStart: string;
  recruitmentEnd: string;
  capacity: number;
  benefits: string;
  mission: string;
  storeInfo: string | null;
  description: string | null;
};

const categoryLabelMap: Record<string, string> = {
  food: '식음료',
  beauty: '뷰티/패션',
  it: 'IT/전자',
  lifestyle: '라이프스타일',
  etc: '기타',
};

const applicationSchema = z.object({
  motivation: z
    .string()
    .min(50, '지원 동기는 최소 50자 이상 작성해주세요.'),
  plannedVisitDate: z.string().min(1, '방문 예정일을 선택해주세요.'),
});

type ApplicationFormValues = z.infer<typeof applicationSchema>;

export default function CampaignDetailPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const { user } = useCurrentUser();
  const { toast } = useToast();

  const [campaign, setCampaign] = useState<CampaignDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionError, setSubmissionError] = useState<string | null>(null);

  const applicationForm = useForm<ApplicationFormValues>({
    resolver: zodResolver(applicationSchema),
    defaultValues: {
      motivation: '',
      plannedVisitDate: '',
    },
  });

  useEffect(() => {
    let active = true;

    const fetchCampaign = async () => {
      if (!params?.id) {
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);
      setNotFound(false);

      try {
        const response = await fetch(`/api/campaigns/${params.id}`);

        if (response.status === 404) {
          if (active) {
            setNotFound(true);
            setCampaign(null);
          }
          return;
        }

        if (!response.ok) {
          throw new Error('체험단 정보를 불러오지 못했습니다.');
        }

        const data = (await response.json()) as CampaignDetail;

        if (active) {
          setCampaign(data);
        }
      } catch (error) {
        console.error(error);
        if (active) {
          setCampaign(null);
          setErrorMessage(
            error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.',
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    fetchCampaign();

    return () => {
      active = false;
    };
  }, [params?.id]);

  const formattedCategory = useMemo(() => {
    if (!campaign || campaign.categories.length === 0) {
      return '미분류';
    }

    return campaign.categories
      .map((category) => categoryLabelMap[category] ?? category)
      .join(', ');
  }, [campaign]);

  const formattedPeriod = useMemo(() => {
    if (!campaign) {
      return '';
    }

    const startDate = campaign.recruitmentStart
      ? new Date(campaign.recruitmentStart).toLocaleDateString()
      : '시작일 미정';
    const endDate = campaign.recruitmentEnd
      ? new Date(campaign.recruitmentEnd).toLocaleDateString()
      : '종료일 미정';

    return `${startDate} ~ ${endDate}`;
  }, [campaign]);

  const userRole = useMemo(() => {
    if (!user) {
      return null;
    }

    const role = user.appMetadata?.role ?? user.userMetadata?.role;

    if (role === 'advertiser' || role === 'influencer') {
      return role;
    }

    return null;
  }, [user]);

  const handleDialogOpenChange = (open: boolean) => {
    setIsDialogOpen(open);
    if (!open) {
      applicationForm.reset();
      setIsSubmitting(false);
      setSubmissionError(null);
    }
  };

  const handleApplicationSubmit = applicationForm.handleSubmit(
    async (values) => {
      try {
        setIsSubmitting(true);
        setSubmissionError(null);

        if (!campaign?.id) {
          setSubmissionError('체험단 정보가 올바르지 않습니다.');
          return;
        }

        const response = await fetch(`/api/campaigns/${campaign.id}/applications`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            motivation: values.motivation,
            visitDate: values.plannedVisitDate,
          }),
        });

        if (response.status === 401) {
          setSubmissionError('로그인이 필요합니다.');
          return;
        }

        if (response.status === 403) {
          setSubmissionError('인플루언서만 지원할 수 있습니다.');
          return;
        }

        if (response.status === 400) {
          const payload = (await response.json()) as { error?: string };
          if (payload?.error === 'Already applied') {
            setSubmissionError('이미 지원한 체험단입니다.');
          } else {
            setSubmissionError(payload?.error ?? '잘못된 요청입니다.');
          }
          return;
        }

        if (!response.ok) {
          const payload = (await response.json()) as { error?: string };
          setSubmissionError(payload?.error ?? '지원에 실패했습니다.');
          return;
        }

        toast({
          title: '지원 완료',
          description: '지원이 완료되었습니다!',
        });

        setIsDialogOpen(false);
        applicationForm.reset();
      } catch (error) {
        console.error(error);
        setSubmissionError('지원에 실패했습니다. 잠시 후 다시 시도해주세요.');
      } finally {
        setIsSubmitting(false);
      }
    },
  );

  const renderFooter = () => {
    if (!user) {
      return (
        <Button variant="secondary" onClick={() => router.push('/login')}>
          로그인이 필요합니다
        </Button>
      );
    }

    if (userRole === 'influencer') {
      return (
        <Dialog open={isDialogOpen} onOpenChange={handleDialogOpenChange}>
          <DialogTrigger asChild>
            <Button>지원하기</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>체험단 지원하기</DialogTitle>
              <DialogDescription>
                체험단에 지원하기 위한 정보를 입력해주세요.
              </DialogDescription>
            </DialogHeader>
            <Form {...applicationForm}>
              <form className="space-y-4" onSubmit={handleApplicationSubmit}>
                <FormField
                  control={applicationForm.control}
                  name="motivation"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>지원 동기 / 각오</FormLabel>
                      <FormControl>
                        <Textarea
                          rows={5}
                          placeholder="체험단에 지원하는 이유와 각오를 50자 이상 작성해주세요."
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={applicationForm.control}
                  name="plannedVisitDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>방문 예정일</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {submissionError && (
                  <p className="text-sm font-medium text-red-600">{submissionError}</p>
                )}

                <DialogFooter className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => handleDialogOpenChange(false)}
                    disabled={isSubmitting}
                  >
                    취소
                  </Button>
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? '지원 중...' : '지원하기'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      );
    }

    if (userRole === 'advertiser') {
      return (
        <Button variant="secondary" onClick={() => router.push(`/campaigns/${campaign?.id}/applications`)}>
          지원자 보기
        </Button>
      );
    }

    return null;
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
        <Link href="/" className="text-sm text-primary hover:underline">
          ← 목록으로 돌아가기
        </Link>

        <Card className="border bg-white shadow-sm">
          {isLoading ? (
            <CardContent className="py-12 text-center text-sm text-slate-500">
              체험단 정보를 불러오는 중입니다...
            </CardContent>
          ) : notFound ? (
            <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
              <p className="text-base font-semibold text-slate-700">요청한 체험단을 찾을 수 없습니다.</p>
              <Button variant="outline" onClick={() => router.push('/')}>
                홈으로 돌아가기
              </Button>
            </CardContent>
          ) : errorMessage ? (
            <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
              <p className="text-base font-semibold text-red-600">오류가 발생했습니다.</p>
              <p className="text-sm text-red-500">{errorMessage}</p>
              <Button variant="outline" onClick={() => router.push('/')}>
                홈으로 돌아가기
              </Button>
            </CardContent>
          ) : campaign ? (
            <>
              <CardHeader className="space-y-2">
                <CardTitle className="text-3xl font-semibold text-slate-900">
                  {campaign.title}
                </CardTitle>
                <CardDescription className="text-sm text-primary">
                  {formattedCategory}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-8 text-sm text-slate-600">
                {campaign.advertiser && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                    <h2 className="text-sm font-semibold text-slate-800">광고주 정보</h2>
                    <div className="mt-2 space-y-1 text-sm text-slate-600">
                      <p>담당자: {campaign.advertiser.name}</p>
                      {campaign.advertiser.companyName && (
                        <p>업체명: {campaign.advertiser.companyName}</p>
                      )}
                      {campaign.advertiser.location && (
                        <p>위치: {campaign.advertiser.location}</p>
                      )}
                    </div>
                  </div>
                )}

                <div className="grid gap-4 rounded-lg bg-slate-50 px-5 py-4 md:grid-cols-2">
                  <InfoItem label="모집 기간" value={formattedPeriod} />
                  <InfoItem label="모집 인원" value={`${campaign.capacity}명`} />
                  <InfoItem
                    label="매장 정보"
                    value={campaign.storeInfo ?? '매장 정보가 제공되지 않았습니다.'}
                  />
                  <InfoItem
                    label="추가 정보"
                    value={campaign.description ?? '추가 정보가 제공되지 않았습니다.'}
                  />
                </div>

                <SectionBlock title="혜택 상세" body={campaign.benefits} />
                <SectionBlock title="미션 안내" body={campaign.mission} />
              </CardContent>

              <div className="flex items-center justify-end border-t px-6 py-4">
                {renderFooter()}
              </div>
            </>
          ) : null}
        </Card>
      </div>

      {isDialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-lg">
            <h2 className="text-lg font-semibold text-slate-800">지원하기</h2>
            <p className="mt-2 text-sm text-slate-600">
              지원 폼은 아직 준비 중입니다. 빠른 시일 내 제공될 예정입니다.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                닫기
              </Button>
              <Button onClick={() => setIsDialogOpen(false)}>확인</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="text-xs uppercase text-slate-400">{label}</span>
      <p className="mt-1 text-sm text-slate-700">{value}</p>
    </div>
  );
}

function SectionBlock({ title, body }: { title: string; body: string }) {
  return (
    <div className="space-y-2">
      <h2 className="text-base font-semibold text-slate-800">{title}</h2>
      <p className="whitespace-pre-wrap rounded-md border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-600">
        {body}
      </p>
    </div>
  );
}

