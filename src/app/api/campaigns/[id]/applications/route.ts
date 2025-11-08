import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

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

  const { data: campaign, error: campaignError } = await supabase
    .from("campaigns")
    .select("advertiser_id")
    .eq("id", campaignId)
    .maybeSingle();

  if (campaignError) {
    return NextResponse.json({ error: campaignError.message }, { status: 500 });
  }

  if (!campaign || campaign.advertiser_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { data, error } = await supabase
    .from("campaign_applications")
    .select(
      `
        *,
        influencer:profiles!influencer_id (
          id,
          name
        )
      `
    )
    .eq("campaign_id", campaignId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data ?? []);
}

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const campaignId = params?.id;

  if (!campaignId) {
    return NextResponse.json(
      { error: "캠페인 ID가 필요합니다." },
      { status: 400 }
    );
  }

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
    .select("id, role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    return NextResponse.json({ error: profileError.message }, { status: 500 });
  }

  if (!profile || profile.role !== "influencer") {
    return NextResponse.json(
      { error: "Only influencers can apply" },
      { status: 403 }
    );
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { motivation, visitDate } = (body ?? {}) as {
    motivation?: string;
    visitDate?: string;
  };

  if (!motivation || !visitDate) {
    return NextResponse.json(
      { error: "motivation and visitDate are required" },
      { status: 400 }
    );
  }

  const { data: existing, error: existingError } = await supabase
    .from("campaign_applications")
    .select("id")
    .eq("campaign_id", campaignId)
    .eq("influencer_id", user.id)
    .maybeSingle();

  if (existingError) {
    return NextResponse.json({ error: existingError.message }, { status: 500 });
  }

  if (existing) {
    return NextResponse.json(
      { error: "Already applied" },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("campaign_applications")
    .insert({
      campaign_id: campaignId,
      influencer_id: user.id,
      motivation,
      planned_visit_date: visitDate,
      status: "submitted",
    })
    .select()
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}

