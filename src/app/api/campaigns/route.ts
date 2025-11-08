import { NextRequest, NextResponse } from "next/server";
import { createClient, createPureClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";

type CampaignRow = Database["public"]["Tables"]["campaigns"]["Row"];
type CampaignCategoryRow =
  Database["public"]["Tables"]["campaign_categories"]["Row"];

type CampaignListItem = {
  id: CampaignRow["id"];
  title: CampaignRow["title"];
  capacity: CampaignRow["capacity"];
  recruitmentStart: CampaignRow["recruitment_start"];
  recruitmentEnd: CampaignRow["recruitment_end"];
  benefits: CampaignRow["benefits"];
  categories: string[];
};

export async function GET(request: NextRequest) {
  const supabase = await createPureClient();
  const { searchParams } = new URL(request.url);

  const search = searchParams.get("search") ?? "";
  const category = searchParams.get("category") ?? "all";

  let query = supabase
    .from("campaigns")
    .select(
      `
        id,
        title,
        capacity,
        recruitment_start,
        recruitment_end,
        benefits,
        campaign_categories ( category )
      `
    )
    .eq("status", "recruiting");

  if (search.trim().length > 0) {
    query = query.ilike("title", `%${search.trim()}%`);
  }

  if (category && category !== "all") {
    query = query.eq("campaign_categories.category", category);
  }

  const { data, error } = await query.order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: error.message },
      {
        status: 500,
      }
    );
  }

  const campaigns: CampaignListItem[] =
    data?.map((campaign) => {
      const categories =
        (campaign.campaign_categories as CampaignCategoryRow[] | null)?.map(
          (item) => item.category
        ) ?? [];

      return {
        id: campaign.id,
        title: campaign.title,
        capacity: campaign.capacity,
        recruitmentStart: campaign.recruitment_start,
        recruitmentEnd: campaign.recruitment_end,
        benefits: campaign.benefits,
        categories,
      };
    }) ?? [];

  return NextResponse.json(campaigns);
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    return NextResponse.json({ error: authError.message }, { status: 500 });
  }

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    return NextResponse.json({ error: profileError.message }, { status: 500 });
  }

  if (!profile || profile.role !== "advertiser") {
    return NextResponse.json(
      { error: "Only advertisers can create" },
      { status: 403 }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload" },
      { status: 400 }
    );
  }

  const payload = body as {
    title?: string;
    description?: string;
    benefits?: string;
    mission?: string;
    capacity?: number;
    recruitmentStart?: string | null;
    recruitmentEnd?: string | null;
  };

  if (
    !payload?.title ||
    !payload?.description ||
    !payload?.benefits ||
    !payload?.mission ||
    typeof payload.capacity !== "number" ||
    payload.capacity < 1
  ) {
    return NextResponse.json(
      { error: "Missing required fields" },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("campaigns")
    .insert({
      advertiser_id: user.id,
      title: payload.title,
      description: payload.description,
      benefits: payload.benefits,
      mission: payload.mission,
      capacity: payload.capacity,
      recruitment_start: payload.recruitmentStart ?? null,
      recruitment_end: payload.recruitmentEnd ?? null,
      status: "recruiting",
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}

