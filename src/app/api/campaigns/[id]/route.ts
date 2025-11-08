import { NextRequest, NextResponse } from "next/server";
import { createPureClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";

type CampaignRow = Database["public"]["Tables"]["campaigns"]["Row"];
type CampaignCategoryRow =
  Database["public"]["Tables"]["campaign_categories"]["Row"];
type ProfileRow = Database["public"]["Tables"]["profiles"]["Row"];
type AdvertiserProfileRow =
  Database["public"]["Tables"]["advertiser_profiles"]["Row"];

type CampaignDetail = {
  id: CampaignRow["id"];
  title: CampaignRow["title"];
  capacity: CampaignRow["capacity"];
  recruitmentStart: CampaignRow["recruitment_start"];
  recruitmentEnd: CampaignRow["recruitment_end"];
  benefits: CampaignRow["benefits"];
  mission: CampaignRow["mission"];
  storeInfo: CampaignRow["store_info"];
  description: CampaignRow["description"];
  categories: string[];
  advertiser?: {
    id: ProfileRow["id"];
    name: ProfileRow["name"];
    companyName?: AdvertiserProfileRow["company_name"];
    location?: AdvertiserProfileRow["location"];
    category?: AdvertiserProfileRow["category"];
  };
};

export async function GET(
  _request: NextRequest,
  { params }: { params: { id: string } }
) {
  const campaignId = params?.id;

  if (!campaignId) {
    return NextResponse.json(
      { error: "캠페인 ID가 필요합니다." },
      { status: 400 }
    );
  }

  const supabase = await createPureClient();

  const { data, error } = await supabase
    .from("campaigns")
    .select(
      `
        *,
        campaign_categories ( category ),
        advertiser:profiles (
          id,
          name,
          advertiser_profiles (
            company_name,
            location,
            category
          )
        )
      `
    )
    .eq("id", campaignId)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: error.message },
      {
        status: 500,
      }
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: "요청한 체험단을 찾을 수 없습니다." },
      { status: 404 }
    );
  }

  const categories =
    (data.campaign_categories as CampaignCategoryRow[] | null)?.map(
      (item) => item.category
    ) ?? [];

  const advertiserProfile = (data.advertiser as
    | (ProfileRow & {
        advertiser_profiles: AdvertiserProfileRow | null;
      })
    | null) ?? {
    advertiser_profiles: null,
    id: "",
    name: "",
  };

  let advertiser: CampaignDetail["advertiser"];

  if (advertiserProfile && advertiserProfile.id) {
    advertiser = {
      id: advertiserProfile.id,
      name: advertiserProfile.name,
      companyName: advertiserProfile.advertiser_profiles?.company_name ?? undefined,
      location: advertiserProfile.advertiser_profiles?.location ?? undefined,
      category: advertiserProfile.advertiser_profiles?.category ?? undefined,
    };
  }

  const response: CampaignDetail = {
    id: data.id,
    title: data.title,
    capacity: data.capacity,
    recruitmentStart: data.recruitment_start,
    recruitmentEnd: data.recruitment_end,
    benefits: data.benefits,
    mission: data.mission,
    storeInfo: data.store_info,
    description: data.description,
    categories,
    advertiser,
  };

  return NextResponse.json(response);
}

