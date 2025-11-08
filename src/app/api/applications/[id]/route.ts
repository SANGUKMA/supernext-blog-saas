import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const applicationId = params?.id;

  if (!applicationId) {
    return NextResponse.json(
      { error: "신청 ID가 필요합니다." },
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

  const { data: application, error: applicationError } = await supabase
    .from("campaign_applications")
    .select(
      `
        *,
        campaign:campaigns!campaign_id (
          advertiser_id
        )
      `
    )
    .eq("id", applicationId)
    .maybeSingle();

  if (applicationError) {
    return NextResponse.json(
      { error: applicationError.message },
      { status: 500 }
    );
  }

  if (!application || application.campaign?.advertiser_id !== user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const { status } = body as { status?: string };

  if (!status || !["selected", "rejected"].includes(status)) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("campaign_applications")
    .update({ status })
    .eq("id", applicationId)
    .select()
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json(
      { error: "신청 정보를 찾을 수 없습니다." },
      { status: 404 }
    );
  }

  return NextResponse.json(data);
}

