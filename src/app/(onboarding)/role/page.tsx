'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components_ui/card';
import { Button } from '@/components_ui/button';
import { Building2, User } from 'lucide-react';

export default function RoleSelectionPage() {
  const router = useRouter();
  const [selectedRole, setSelectedRole] = useState<'advertiser' | 'influencer' | null>(null);

  const handleContinue = () => {
    if (!selectedRole) return;

    if (selectedRole === 'influencer') {
      router.push('/onboarding/influencer');
    } else {
      router.push('/onboarding/advertiser');
    }
  };

  return (
    <Card>
      <CardHeader className="text-center">
        <CardTitle className="text-2xl">역할 선택</CardTitle>
        <CardDescription>
          블로그 체험단 플랫폼에서 어떤 역할로 활동하시겠어요?
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4">
          <button
            onClick={() => setSelectedRole('advertiser')}
            className={`p-6 border-2 rounded-lg text-left transition-all hover:border-primary ${
              selectedRole === 'advertiser' ? 'border-primary bg-primary/5' : 'border-border'
            }`}
          >
            <div className="flex items-start gap-4">
              <div className="p-3 bg-primary/10 rounded-lg">
                <Building2 className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg mb-1">광고주</h3>
                <p className="text-sm text-muted-foreground">
                  체험단을 모집하고 인플루언서를 선정하여 마케팅을 진행합니다.
                </p>
              </div>
            </div>
          </button>

          <button
            onClick={() => setSelectedRole('influencer')}
            className={`p-6 border-2 rounded-lg text-left transition-all hover:border-primary ${
              selectedRole === 'influencer' ? 'border-primary bg-primary/5' : 'border-border'
            }`}
          >
            <div className="flex items-start gap-4">
              <div className="p-3 bg-primary/10 rounded-lg">
                <User className="w-6 h-6 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-lg mb-1">인플루언서</h3>
                <p className="text-sm text-muted-foreground">
                  체험단에 지원하고 제품/서비스를 체험한 후 리뷰를 작성합니다.
                </p>
              </div>
            </div>
          </button>
        </div>

        <Button
          onClick={handleContinue}
          disabled={!selectedRole}
          className="w-full"
          size="lg"
        >
          계속하기
        </Button>
      </CardContent>
    </Card>
  );
}

