export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          role: Database["public"]["Enums"]["user_role"];
          name: string;
          phone: string;
          onboarding_completed: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          role: Database["public"]["Enums"]["user_role"];
          name: string;
          phone: string;
          onboarding_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          role?: Database["public"]["Enums"]["user_role"];
          name?: string;
          phone?: string;
          onboarding_completed?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey";
            columns: ["id"];
            referencedRelation: "users";
            referencedColumns: ["id"];
          }
        ];
      };
      advertiser_profiles: {
        Row: {
          profile_id: string;
          company_name: string;
          business_number: string;
          location: string | null;
          category: string | null;
          homepage_url: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          profile_id: string;
          company_name: string;
          business_number: string;
          location?: string | null;
          category?: string | null;
          homepage_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          company_name?: string;
          business_number?: string;
          location?: string | null;
          category?: string | null;
          homepage_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "advertiser_profiles_profile_id_fkey";
            columns: ["profile_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      influencer_profiles: {
        Row: {
          profile_id: string;
          birthdate: string | null;
          primary_channel: Database["public"]["Enums"]["sns_platform"] | null;
          bio: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          profile_id: string;
          birthdate?: string | null;
          primary_channel?: Database["public"]["Enums"]["sns_platform"] | null;
          bio?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          birthdate?: string | null;
          primary_channel?: Database["public"]["Enums"]["sns_platform"] | null;
          bio?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "influencer_profiles_profile_id_fkey";
            columns: ["profile_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      influencer_channels: {
        Row: {
          id: string;
          profile_id: string;
          platform: Database["public"]["Enums"]["sns_platform"];
          handle: string;
          url: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          profile_id: string;
          platform: Database["public"]["Enums"]["sns_platform"];
          handle: string;
          url: string;
          created_at?: string;
        };
        Update: {
          profile_id?: string;
          platform?: Database["public"]["Enums"]["sns_platform"];
          handle?: string;
          url?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "influencer_channels_profile_id_fkey";
            columns: ["profile_id"];
            referencedRelation: "influencer_profiles";
            referencedColumns: ["profile_id"];
          }
        ];
      };
      campaigns: {
        Row: {
          id: string;
          advertiser_id: string;
          title: string;
          summary: string | null;
          description: string | null;
          mission: string;
          benefits: string;
          store_info: string | null;
          recruitment_start: string;
          recruitment_end: string;
          capacity: number;
          status: Database["public"]["Enums"]["campaign_status"];
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          advertiser_id: string;
          title: string;
          summary?: string | null;
          description?: string | null;
          mission: string;
          benefits: string;
          store_info?: string | null;
          recruitment_start: string;
          recruitment_end: string;
          capacity: number;
          status?: Database["public"]["Enums"]["campaign_status"];
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          advertiser_id?: string;
          title?: string;
          summary?: string | null;
          description?: string | null;
          mission?: string;
          benefits?: string;
          store_info?: string | null;
          recruitment_start?: string;
          recruitment_end?: string;
          capacity?: number;
          status?: Database["public"]["Enums"]["campaign_status"];
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "campaigns_advertiser_id_fkey";
            columns: ["advertiser_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      campaign_categories: {
        Row: {
          campaign_id: string;
          category: string;
        };
        Insert: {
          campaign_id: string;
          category: string;
        };
        Update: {
          campaign_id?: string;
          category?: string;
        };
        Relationships: [
          {
            foreignKeyName: "campaign_categories_campaign_id_fkey";
            columns: ["campaign_id"];
            referencedRelation: "campaigns";
            referencedColumns: ["id"];
          }
        ];
      };
      campaign_media: {
        Row: {
          id: string;
          campaign_id: string;
          url: string;
          media_type: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          campaign_id: string;
          url: string;
          media_type: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          campaign_id?: string;
          url?: string;
          media_type?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "campaign_media_campaign_id_fkey";
            columns: ["campaign_id"];
            referencedRelation: "campaigns";
            referencedColumns: ["id"];
          }
        ];
      };
      campaign_applications: {
        Row: {
          id: string;
          campaign_id: string;
          influencer_id: string;
          status: Database["public"]["Enums"]["application_status"];
          motivation: string | null;
          planned_visit_date: string | null;
          submitted_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          campaign_id: string;
          influencer_id: string;
          status?: Database["public"]["Enums"]["application_status"];
          motivation?: string | null;
          planned_visit_date?: string | null;
          submitted_at?: string;
          updated_at?: string;
        };
        Update: {
          campaign_id?: string;
          influencer_id?: string;
          status?: Database["public"]["Enums"]["application_status"];
          motivation?: string | null;
          planned_visit_date?: string | null;
          submitted_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "campaign_applications_campaign_id_fkey";
            columns: ["campaign_id"];
            referencedRelation: "campaigns";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campaign_applications_influencer_id_fkey";
            columns: ["influencer_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      campaign_selection_logs: {
        Row: {
          id: string;
          application_id: string;
          previous_status: Database["public"]["Enums"]["application_status"] | null;
          new_status: Database["public"]["Enums"]["application_status"];
          changed_by: string;
          note: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          application_id: string;
          previous_status?: Database["public"]["Enums"]["application_status"] | null;
          new_status: Database["public"]["Enums"]["application_status"];
          changed_by: string;
          note?: string | null;
          created_at?: string;
        };
        Update: {
          application_id?: string;
          previous_status?: Database["public"]["Enums"]["application_status"] | null;
          new_status?: Database["public"]["Enums"]["application_status"];
          changed_by?: string;
          note?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "campaign_selection_logs_application_id_fkey";
            columns: ["application_id"];
            referencedRelation: "campaign_applications";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "campaign_selection_logs_changed_by_fkey";
            columns: ["changed_by"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
      notifications: {
        Row: {
          id: string;
          recipient_id: string;
          type: string;
          payload: Record<string, unknown> | null;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          recipient_id: string;
          type: string;
          payload?: Record<string, unknown> | null;
          read_at?: string | null;
          created_at?: string;
        };
        Update: {
          recipient_id?: string;
          type?: string;
          payload?: Record<string, unknown> | null;
          read_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "notifications_recipient_id_fkey";
            columns: ["recipient_id"];
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          }
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      user_role: "advertiser" | "influencer";
      sns_platform: "naver_blog" | "youtube" | "instagram" | "threads" | "other";
      campaign_status: "draft" | "recruiting" | "closed" | "selected";
      application_status: "submitted" | "selected" | "rejected";
    };
    CompositeTypes: Record<string, never>;
  };
};

export type SupabaseUserMetadata = {
  role?: Database["public"]["Enums"]["user_role"];
  onboardingCompleted?: boolean;
} & Record<string, unknown>;
