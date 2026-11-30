// Mirrors supabase/migrations/*. Hand-written in the same shape as `supabase gen types typescript`;
// regenerate with `npm run db:types` once the local Supabase stack is running.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type ObjectiveRow = {
  id: string;
  user_id: string;
  review_year_id: string;
  title: string;
  description: string | null;
  target_date: string | null;
  position: number;
  rating: number | null;
  rating_updated_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Database = {
  public: {
    Tables: {
      review_years: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          starts_on: string;
          ends_on: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          name: string;
          starts_on: string;
          ends_on: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          starts_on?: string;
          ends_on?: string;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      objectives: {
        Row: ObjectiveRow;
        Insert: {
          id?: string;
          user_id?: string;
          review_year_id: string;
          title: string;
          description?: string | null;
          target_date?: string | null;
          position?: number;
          rating?: number | null;
          rating_updated_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          review_year_id?: string;
          title?: string;
          description?: string | null;
          target_date?: string | null;
          position?: number;
          rating?: number | null;
          rating_updated_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'objectives_review_year_fk';
            columns: ['review_year_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'review_years';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      evidence_items: {
        Row: {
          id: string;
          user_id: string;
          objective_id: string;
          kind: 'jira' | 'bitbucket_pr' | 'link' | 'image' | 'note';
          title: string;
          description: string | null;
          url: string | null;
          note_body: string | null;
          image_path: string | null;
          thumb_path: string | null;
          image_width: number | null;
          image_height: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string;
          objective_id: string;
          kind: 'jira' | 'bitbucket_pr' | 'link' | 'image' | 'note';
          title: string;
          description?: string | null;
          url?: string | null;
          note_body?: string | null;
          image_path?: string | null;
          thumb_path?: string | null;
          image_width?: number | null;
          image_height?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          objective_id?: string;
          kind?: 'jira' | 'bitbucket_pr' | 'link' | 'image' | 'note';
          title?: string;
          description?: string | null;
          url?: string | null;
          note_body?: string | null;
          image_path?: string | null;
          thumb_path?: string | null;
          image_width?: number | null;
          image_height?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'evidence_items_objective_fk';
            columns: ['objective_id', 'user_id'];
            isOneToOne: false;
            referencedRelation: 'objectives';
            referencedColumns: ['id', 'user_id'];
          },
        ];
      };
      reminder_settings: {
        Row: {
          user_id: string;
          paused: boolean;
          paused_until: string | null;
          updated_at: string;
        };
        Insert: {
          user_id?: string;
          paused?: boolean;
          paused_until?: string | null;
          updated_at?: string;
        };
        Update: {
          user_id?: string;
          paused?: boolean;
          paused_until?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          device_label: string | null;
          created_at: string;
          last_success_at: string | null;
          failure_count: number;
        };
        Insert: {
          id?: string;
          user_id?: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          device_label?: string | null;
          created_at?: string;
          last_success_at?: string | null;
          failure_count?: number;
        };
        Update: {
          id?: string;
          user_id?: string;
          endpoint?: string;
          p256dh?: string;
          auth?: string;
          device_label?: string | null;
          created_at?: string;
          last_success_at?: string | null;
          failure_count?: number;
        };
        Relationships: [];
      };
      reminder_runs: {
        Row: {
          run_date: string;
          started_at: string;
          sent_count: number;
          failed_count: number;
        };
        Insert: {
          run_date: string;
          started_at?: string;
          sent_count?: number;
          failed_count?: number;
        };
        Update: {
          run_date?: string;
          started_at?: string;
          sent_count?: number;
          failed_count?: number;
        };
        Relationships: [];
      };
    };
    Views: {
      objective_overview: {
        Row: ObjectiveRow & { evidence_count: number };
        Relationships: [];
      };
    };
    Functions: { [_ in never]: never };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database['public'];

export type Tables<T extends keyof PublicSchema['Tables']> = PublicSchema['Tables'][T]['Row'];
export type TablesInsert<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof PublicSchema['Tables']> =
  PublicSchema['Tables'][T]['Update'];
export type Views<T extends keyof PublicSchema['Views']> = PublicSchema['Views'][T]['Row'];
