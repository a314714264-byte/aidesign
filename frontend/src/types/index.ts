// ==================== 通用类型 ====================

export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  data: T;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface PaginationParams {
  page?: number;
  page_size?: number;
}

// ==================== 用户与认证 ====================

export interface User {
  id: string;
  username: string;
  email: string;
  avatar_url?: string;
  credits: number;
  role: 'user' | 'admin';
  created_at: string;
}

export interface LoginRequest {
  /** 支持用户名或邮箱 */
  email: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  invite_code: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: User;
}

export interface RefreshTokenRequest {
  refresh_token: string;
}

// ==================== 模型 ====================

export interface Model {
  id: string;
  name: string;
  provider: string;
  type: 'image' | 'video' | 'chat';
  description?: string;
  icon_url?: string;
  base_cost: number;
  is_active: boolean;
  sort_order: number;
}

export interface ModelParam {
  name: string;
  display_name: string;
  type: 'text' | 'number' | 'select' | 'slider';
  default_value: string | number;
  min_value?: number;
  max_value?: number;
  step?: number;
  options?: { label: string; value: string | number }[];
  description?: string;
  required?: boolean;
}

// ==================== 生成任务 ====================

export type TaskStatus = 'pending' | 'queued' | 'processing' | 'completed' | 'failed';

export interface GenerationTask {
  id: string;
  user_id?: string;
  username?: string;
  model_id: string;
  model_name?: string;
  type: 'image' | 'video' | 'chat';
  status: TaskStatus;
  prompt: string;
  negative_prompt?: string;
  params: Record<string, unknown>;
  result_url?: string;
  result_urls?: string[];
  cost_credits: number;
  error_message?: string;
  progress?: string;
  created_at: string;
  completed_at?: string;
}

export interface GenerateImageRequest {
  model_id: string;
  prompt: string;
  negative_prompt?: string;
  images?: string[];
  params: Record<string, unknown>;
}

export interface GenerateVideoRequest {
  model_id: string;
  prompt: string;
  images?: string[];
  videos?: string[];
  audios?: string[];
  params: Record<string, unknown>;
}

// ==================== 积分 ====================

export type CreditLogType = 'recharge' | 'consume' | 'refund' | 'admin_adjust';

export interface CreditLog {
  id: string;
  user_id: string;
  username?: string;
  change_amount: number;
  balance_after: number;
  reason: string;
  remark?: string;
  related_id?: string;
  created_at: string;
}

export interface AdminRechargeRequest {
  user_id?: string;
  username?: string;
  amount: number;
  remark?: string;
}

// ==================== 管理后台 ====================

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  avatar_url?: string;
  credits: number;
  role: 'user' | 'admin';
  status: 'active' | 'disabled';
  created_at: string;
}

export interface AdminModel {
  id: string;
  name: string;
  provider: string;
  type: 'image' | 'video' | 'chat';
  description?: string;
  is_active: boolean;
  base_cost: number;
  config: {
    supported_params?: Record<string, ModelParamConfig>;
    max_images?: number;
    max_videos?: number;
    max_prompt_length?: number;
    max_negative_prompt_length?: number;
    supported_modes?: string[];
    max_duration?: number;
    callback_url?: string;
  };
  sort_order: number;
  created_at: string;
}

export interface ApiKey {
  id: string;
  model_id: string;
  model_name?: string;
  masked_key: string;
  is_active: boolean;
  created_at: string;
}

export interface DashboardStats {
  total_users: number;
  total_generations: number;
  total_image_gens: number;
  total_video_gens: number;
  total_credits_used: number;
  processing_count: number;
  active_models: number;
  today_users: number;
  today_generations: number;
  recent_tasks: GenerationTask[];
}

// ==================== 作品展示 ====================

export interface GalleryItem {
  id: string;
  type: 'image' | 'video';
  prompt: string;
  negative_prompt?: string;
  params: Record<string, unknown>;
  result_url?: string;
  result_urls?: string[];
  model_id: string;
  model_name: string;
  username: string;
  cost_credits: number;
  created_at: string;
}

export interface ModelDetail extends Model {
  config: {
    supported_params?: Record<string, ModelParamConfig>;
    max_images?: number;
    max_videos?: number;
    max_prompt_length?: number;
    max_negative_prompt_length?: number;
    supported_modes?: string[];
    max_duration?: number;
    callback_url?: string;
  };
}

export interface ModelParamConfig {
  label: string;
  type: 'select' | 'number' | 'text' | 'slider';
  default?: unknown;
  min?: number;
  max?: number;
  step?: number;
  description?: string;
  options?: ModelParamOption[];
}

export interface ModelParamOption {
  label: string;
  value: string | number;
  cost?: number;
}

// ==================== 邀请码 ====================

export interface InviteCode {
  id: string;
  code: string;
  status: 'unused' | 'used';
  used_by?: string;
  used_at?: string;
  created_by?: string;
  created_at: string;
}

// ==================== 工作流 ====================

export interface FormFieldSchema {
  node_id: string;
  field: string;
  type: 'textarea' | 'text' | 'slider' | 'select' | 'seed' | 'image_upload' | 'number';
  label: string;
  default?: unknown;
  options?: unknown[];
  min?: number;
  max?: number;
  step?: number;
  required?: boolean;
  group?: string;
  visible?: boolean;
}

export interface WorkflowTemplate {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  cover_image?: string;
  workflow_json?: Record<string, unknown>;
  form_schema?: FormFieldSchema[];
  input_nodes?: Record<string, unknown>;
  output_nodes?: Record<string, unknown>;
  is_public: boolean;
  status: 'draft' | 'pending' | 'approved' | 'rejected';
  run_count: number;
  credits_per_run: number;
  created_at?: string;
  updated_at?: string;
}

export interface WorkflowRun {
  id: string;
  template_id: string;
  template_name?: string;
  user_id: string;
  input_data?: Record<string, unknown>;
  status: 'pending' | 'running' | 'success' | 'failed';
  prompt_id?: string;
  result_data?: {
    images?: { url: string; filename: string }[];
    outputs?: Record<string, unknown>;
  };
  credits_consumed: number;
  error_message?: string;
  started_at?: string;
  completed_at?: string;
  created_at?: string;
}

export interface ComfyUIStatus {
  connected: boolean;
  data?: {
    system?: Record<string, unknown>;
    devices?: Array<Record<string, unknown>>;
  };
  error?: string;
}

export interface SystemConfig {
  key: string;
  value: string | null;
}
