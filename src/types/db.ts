// DB row types matching the shared schema contract.
// The Postgres tables use snake_case columns, so API responses carry
// snake_case keys (commodity_id, price_avg, ...).
//
// NOTE: these are type aliases (not interfaces) so they satisfy the
// `GenericTable.Row: Record<string, unknown>` constraint used by
// supabase-js's typed client.

export type Commodity = {
  id: number;
  name: string;
  category: string;
  unit: string | null;
};

export type Market = {
  id: number;
  name: string;
};

export type Price = {
  id: number;
  date: string;
  commodity_id: number;
  market_id: number;
  source_id?: string | null;
  price_type?: string | null;
  price_low: number | null;
  price_high: number | null;
  price_avg: number;
  unit?: string | null;
  source_pdf: string | null;
};

export type PriceWithRelations = Price & {
  commodity?: Commodity | null;
  market?: Market | null;
};

export type Prediction = {
  id: number;
  commodity_id: number;
  market_id: number;
  model_date: string;
  horizon_day: number;
  price_low: number | null;
  price_high: number | null;
  price_avg: number | null;
  created_at: string;
};

export type PredictionWithRelations = Prediction & {
  commodity?: Commodity | null;
  market?: Market | null;
};

/** Minimal Supabase Database generic for type-safe `.from()` calls. */
export interface Database {
  public: {
    Tables: {
      commodity: {
        Row: Commodity;
        Insert: Omit<Commodity, 'id'>;
        Update: Partial<Commodity>;
        Relationships: [];
      };
      market: {
        Row: Market;
        Insert: Omit<Market, 'id'>;
        Update: Partial<Market>;
        Relationships: [];
      };
      price_series: {
        Row: { series_id: number; source_id: string; commodity_id: number; market_id: number; price_type: string; unit: string };
        Insert: never;
        Update: never;
        Relationships: [
          { foreignKeyName: 'price_series_market_id_fkey'; columns: ['market_id']; isOneToOne: false; referencedRelation: 'market'; referencedColumns: ['id'] },
        ];
      };
      price_point: {
        Row: { series_id: number; date: string; avg_cents: number; low_cents: number | null; high_cents: number | null };
        Insert: never;
        Update: never;
        Relationships: [
          { foreignKeyName: 'price_point_series_id_fkey'; columns: ['series_id']; isOneToOne: false; referencedRelation: 'price_series'; referencedColumns: ['series_id'] },
        ];
      };
      price: {
        Row: Price;
        Insert: Omit<Price, 'id'>;
        Update: Partial<Price>;
        Relationships: [];
      };
      prediction: {
        Row: Prediction;
        Insert: Omit<Prediction, 'id'>;
        Update: Partial<Prediction>;
        Relationships: [];
      };
      news_articles: {
        Row: {
          id: number;
          headline_si: string | null;
          headline_ta: string | null;
          headline_en: string | null;
          summary_si: string | null;
          summary_ta: string | null;
          summary_en: string | null;
          category: string | null;
          source: string | null;
          source_url: string | null;
          published_ago: string | null;
          published_at: string | null;
          created_at: string | null;
          related_crop: string | null;
          image_url: string | null;
        };
        Insert: { headline_en?: string | null };
        Update: { headline_en?: string | null };
        Relationships: [];
      };
      push_tokens: {
        Row: {
          id: number;
          token: string;
          platform: string;
          app_id: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          token: string;
          platform: string;
          app_id?: string;
          updated_at?: string;
        };
        Update: {
          token?: string;
          platform?: string;
          app_id?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      register_push_token: { Args: { device_token: string; device_platform: string }; Returns: undefined };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
