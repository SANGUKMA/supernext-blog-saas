'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components_ui/form';
import { Input } from '@/components_ui/input';
import { Button } from '@/components_ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components_ui/select';

const advertiserSchema = z.object({
  businessName: z.string().min(1, '업체명을 입력해주세요.'),
  location: z.string().min(1, '위치를 입력해주세요.'),
  category: z.enum(['food', 'beauty', 'it', 'lifestyle', 'etc'], {
    required_error: '카테고리를 선택해주세요.',
  }),
  businessNumber: z
    .string()
    .length(10, '사업자등록번호는 10자리 숫자입니다.')
    .regex(/^\d+$/, '숫자만 입력해주세요.'),
});

type AdvertiserFormValues = z.infer<typeof advertiserSchema>;

const categoryOptions = [
  { label: '식음료', value: 'food' },
  { label: '뷰티/패션', value: 'beauty' },
  { label: 'IT/전자', value: 'it' },
  { label: '라이프스타일', value: 'lifestyle' },
  { label: '기타', value: 'etc' },
] as const;

export default function AdvertiserOnboardingPage() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<AdvertiserFormValues>({
    resolver: zodResolver(advertiserSchema),
    defaultValues: {
      businessName: '',
      location: '',
      category: categoryOptions[0].value,
      businessNumber: '',
    },
  });

  const onSubmit = async (values: AdvertiserFormValues) => {
    setIsSubmitting(true);

    const payload = {
      role: 'advertiser',
      name: '임시사용자',
      phone: '010-0000-0000',
      advertiser: {
        businessName: values.businessName,
        location: values.location,
        category: values.category,
        businessNumber: values.businessNumber,
      },
    };

    try {
      const response = await fetch('/api/onboarding', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error('Failed to submit advertiser onboarding');
      }

      router.push('/dashboard');
    } catch (error) {
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold">광고주 온보딩</h1>
        <p className="text-sm text-muted-foreground">
          업체 정보를 입력해 체험단을 준비하세요.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormField
            control={form.control}
            name="businessName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>업체명</FormLabel>
                <FormControl>
                  <Input placeholder="예: 슈퍼네스트 카페" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="location"
            render={({ field }) => (
              <FormItem>
                <FormLabel>위치</FormLabel>
                <FormControl>
                  <Input placeholder="예: 서울시 강남구" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="category"
            render={({ field }) => (
              <FormItem>
                <FormLabel>카테고리</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="카테고리를 선택하세요" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {categoryOptions.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="businessNumber"
            render={({ field }) => (
              <FormItem>
                <FormLabel>사업자등록번호</FormLabel>
                <FormControl>
                  <Input placeholder="10자리 숫자" maxLength={10} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex items-center justify-end gap-3">
            <Button type="button" variant="outline">
              임시저장
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? '제출 중...' : '제출'}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}

