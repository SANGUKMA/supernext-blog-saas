'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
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

const channelOptions = [
  { label: '인스타그램', value: 'instagram' },
  { label: '유튜브', value: 'youtube' },
  { label: '블로그', value: 'naver_blog' },
  { label: '틱톡', value: 'other' },
] as const;

const influencerSchema = z.object({
  birthdate: z.string().min(1, '생년월일을 선택해주세요.'),
  channelType: z.enum(channelOptions.map((option) => option.value) as [
    'instagram',
    'youtube',
    'naver_blog',
    'other',
  ]),
  channelName: z.string().min(1, '채널명을 입력해주세요.'),
  channelUrl: z
    .string()
    .url('유효한 URL을 입력해주세요.')
    .min(1, '채널 URL을 입력해주세요.'),
});

type InfluencerFormValues = z.infer<typeof influencerSchema>;

type ChannelItem = {
  platform: InfluencerFormValues['channelType'];
  handle: string;
  url: string;
};

export default function InfluencerOnboardingPage() {
  const router = useRouter();
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<InfluencerFormValues>({
    resolver: zodResolver(influencerSchema),
    defaultValues: {
      birthdate: '',
      channelType: channelOptions[0].value,
      channelName: '',
      channelUrl: '',
    },
  });

  const hasChannels = useMemo(() => channels.length > 0, [channels.length]);

  const handleAddChannel = async () => {
    const isValid = await form.trigger(['channelType', 'channelName', 'channelUrl']);

    if (!isValid) {
      return;
    }

    const values = form.getValues();
    setChannels((prev) => [
      ...prev,
      {
        platform: values.channelType,
        handle: values.channelName,
        url: values.channelUrl,
      },
    ]);

    form.setValue('channelName', '');
    form.setValue('channelUrl', '');
  };

  const onSubmit = async (values: InfluencerFormValues) => {
    setIsSubmitting(true);

    const payloadChannels: ChannelItem[] =
      channels.length > 0
        ? channels
        : [
            {
              platform: values.channelType,
              handle: values.channelName,
              url: values.channelUrl,
            },
          ];

    const payload = {
      role: 'influencer',
      name: '임시 사용자',
      phone: '010-0000-0000',
      influencer: {
        birthdate: values.birthdate,
        primaryChannel: values.channelType,
      },
      channels: payloadChannels,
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
        throw new Error('Failed to submit onboarding data');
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
        <h1 className="text-2xl font-semibold">인플루언서 온보딩</h1>
        <p className="text-sm text-muted-foreground">
          기본 정보를 입력하고 채널을 추가해주세요.
        </p>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <FormField
            control={form.control}
            name="birthdate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>생년월일</FormLabel>
                <FormControl>
                  <Input type="date" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="space-y-4 rounded-lg border p-4">
            <h2 className="text-lg font-medium">대표 채널</h2>
            <FormField
              control={form.control}
              name="channelType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>채널 유형</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="채널 유형을 선택하세요" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {channelOptions.map((option) => (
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
              name="channelName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>채널명</FormLabel>
                  <FormControl>
                    <Input placeholder="예: my_influencer_account" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="channelUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>채널 URL</FormLabel>
                  <FormControl>
                    <Input placeholder="https://example.com" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="button" variant="outline" onClick={handleAddChannel}>
              채널 추가
            </Button>

            {hasChannels && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">추가된 채널</h3>
                <ul className="space-y-1 text-sm text-muted-foreground">
                  {channels.map((channel, index) => {
                    const label =
                      channelOptions.find((option) => option.value === channel.platform)
                        ?.label ?? channel.platform;
                    return (
                      <li key={`${channel.platform}-${channel.handle}-${index}`}>
                        {label} · {channel.handle} · {channel.url}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>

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

