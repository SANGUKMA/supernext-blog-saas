'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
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
import { Input } from '@/components_ui/input';
import { Textarea } from '@/components_ui/textarea';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';

const createCampaignSchema = z.object({
  title: z.string().min(1, '제목을 입력해주세요.'),
  description: z.string().min(1, '설명을 입력해주세요.'),
  benefits: z.string().min(1, '혜택을 입력해주세요.'),
  mission: z.string().min(1, '미션 내용을 입력해주세요.'),
  capacity: z
    .number({ invalid_type_error: '모집 인원을 입력해주세요.' })
    .int('정수를 입력해주세요.')
    .min(1, '모집 인원은 1명 이상이어야 합니다.'),
  recruitmentStart: z.string().optional(),
  recruitmentEnd: z.string().optional(),
});

type CreateCampaignValues = z.infer<typeof createCampaignSchema>;

type CreateCampaignDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children?: React.ReactNode;
};

export function CreateCampaignDialog({
  open,
  onOpenChange,
  children,
}: CreateCampaignDialogProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const form = useForm<CreateCampaignValues>({
    resolver: zodResolver(createCampaignSchema),
    defaultValues: {
      title: '',
      description: '',
      benefits: '',
      mission: '',
      capacity: 1,
      recruitmentStart: '',
      recruitmentEnd: '',
    },
  });

  const handleClose = (nextOpen: boolean) => {
    if (!nextOpen) {
      form.reset();
      setErrorMessage(null);
      setIsSubmitting(false);
    }
    onOpenChange(nextOpen);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/campaigns', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...values,
          recruitmentStart: values.recruitmentStart || null,
          recruitmentEnd: values.recruitmentEnd || null,
        }),
      });

      if (response.status === 401) {
        setErrorMessage('로그인이 필요합니다.');
        return;
      }

      if (response.status === 403) {
        setErrorMessage('광고주만 체험단을 등록할 수 있습니다.');
        return;
      }

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        setErrorMessage(payload?.error ?? '체험단 등록에 실패했습니다.');
        return;
      }

      toast({
        title: '체험단이 등록되었습니다.',
        description: '새로운 체험단이 성공적으로 등록되었습니다.',
      });

      handleClose(false);
      router.push('/campaigns/manage');
    } catch (error) {
      console.error(error);
      setErrorMessage('체험단 등록에 실패했습니다. 잠시 후 다시 시도해주세요.');
    } finally {
      setIsSubmitting(false);
    }
  });

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      {children ? <DialogTrigger asChild>{children}</DialogTrigger> : null}
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>체험단 등록</DialogTitle>
          <DialogDescription>
            모집 정보를 입력해 새로운 체험단을 등록하세요.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={onSubmit} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>체험단 제목</FormLabel>
                  <FormControl>
                    <Input placeholder="예: 신제품 런칭 체험단" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>체험단 설명</FormLabel>
                  <FormControl>
                    <Textarea rows={4} placeholder="체험단 소개와 주요 내용을 작성해주세요." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="benefits"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>제공 혜택</FormLabel>
                  <FormControl>
                    <Textarea rows={3} placeholder="지원자에게 제공될 혜택을 작성해주세요." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="mission"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>미션 내용</FormLabel>
                  <FormControl>
                    <Textarea rows={3} placeholder="참여자가 수행해야 할 미션을 작성해주세요." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="capacity"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>모집 인원</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      min={1}
                      value={field.value === undefined ? '' : field.value}
                      onChange={(event) => {
                        const nextValue = event.target.value;
                        if (nextValue === '') {
                          field.onChange(undefined);
                        } else {
                          field.onChange(Number(nextValue));
                        }
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 md:grid-cols-2">
              <FormField
                control={form.control}
                name="recruitmentStart"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>모집 시작일</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="recruitmentEnd"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>모집 종료일</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {errorMessage && (
              <p className="text-sm font-medium text-red-600">{errorMessage}</p>
            )}

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleClose(false)}
                disabled={isSubmitting}
              >
                취소
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? '등록 중...' : '체험단 등록'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

