export type QuestionnaireStatus = 'draft' | 'published' | 'closed';

export type QuestionType = 'likert' | 'single_choice' | 'multiple_choice' | 'text' | 'number';

export type TestApplicationType = 'pre_test' | 'post_test';

export type TestApplicationStatus = 'draft' | 'active' | 'closed';

export type TestParticipantStatus = 'pending' | 'in_progress' | 'completed';

export interface QuestionnaireOption {
  id: string;
  question_id: string;
  label: string;
  value: number | string;
  order: number;
}

export interface QuestionnaireQuestion {
  id: string;
  questionnaire_id: string;
  dimension_id?: string;
  question: string;
  description?: string;
  type: QuestionType;
  required: boolean;
  order: number;
  options?: QuestionnaireOption[];
  created_at?: string;
  updated_at?: string;
}

export interface QuestionnaireDimension {
  id: string;
  questionnaire_id: string;
  name: string;
  description?: string;
  order: number;
  questions?: QuestionnaireQuestion[];
  created_at?: string;
  updated_at?: string;
}

export interface Questionnaire {
  id: string;
  title: string;
  description: string;
  instructions: string;
  institution?: string;
  school?: string;
  document_type?: string;
  author?: string;
  status: QuestionnaireStatus;
  is_demo?: boolean;
  dimensions_count?: number;
  questions_count?: number;
  dimensions?: QuestionnaireDimension[];
  questions?: QuestionnaireQuestion[];
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface Participant {
  id: string;
  name: string;
  email: string;
  document_number: string;
  created_at: string;
  updated_at: string;
}

export interface TestApplication {
  id: string;
  questionnaire_id: string;
  type: TestApplicationType;
  name: string;
  status: TestApplicationStatus;
  starts_at?: string;
  ends_at?: string;
  questionnaire_title?: string;
  total_participants?: number;
  completed_participants?: number;
  created_at: string;
  updated_at: string;
}

export interface TestParticipant {
  id: string;
  test_application_id: string;
  participant_id: string;
  status: TestParticipantStatus;
  started_at?: string;
  completed_at?: string;
  ip_address?: string;
  participant?: Participant;
  test_application?: TestApplication;
  created_at: string;
  updated_at: string;
}

export interface TestResponse {
  id: string;
  test_participant_id: string;
  question_id: string;
  option_id?: string;
  value: number;
  text_value?: string;
  answered_at: string;
  ip_address?: string;
  created_at: string;
  updated_at: string;
}

export interface DimensionResult {
  dimension_id: string;
  dimension_name: string;
  average: number;
  questions_count: number;
  question_averages: {
    question_id: string;
    question: string;
    order: number;
    average: number;
    total_responses: number;
  }[];
}

export interface QuestionResult {
  question_id: string;
  question: string;
  dimension_id?: string;
  dimension_name?: string;
  order: number;
  average: number;
  distribution: { [value: number]: number };
  total_responses: number;
}

export interface ApplicationResults {
  application_id: string;
  application_name: string;
  application_type: TestApplicationType;
  questionnaire_title: string;
  total_assigned: number;
  completed_count: number;
  pending_count: number;
  overall_average: number;
  dimensions: DimensionResult[];
  questions: QuestionResult[];
}

export interface ComparisonDimension {
  dimension_id: string;
  dimension_name: string;
  pre_average: number;
  post_average: number;
  difference: number; // post_average - pre_average
  percentage_change: number;
}

export interface ComparisonQuestion {
  question_id: string;
  question: string;
  dimension_name?: string;
  order: number;
  pre_average: number;
  post_average: number;
  difference: number;
}

export interface ComparisonParticipant {
  participant_id: string;
  name: string;
  document_number: string;
  pre_overall: number;
  post_overall: number;
  difference: number;
  pre_completed_at?: string;
  post_completed_at?: string;
  ip_address_pre?: string;
  ip_address_post?: string;
  dimensions: {
    dimension_id: string;
    dimension_name: string;
    pre_average: number;
    post_average: number;
    difference: number;
  }[];
}

export interface ComparisonResult {
  questionnaire_title: string;
  pre_application_name: string;
  post_application_name: string;
  pre_overall_average: number;
  post_overall_average: number;
  overall_difference: number;
  dimensions: ComparisonDimension[];
  questions: ComparisonQuestion[];
  participants: ComparisonParticipant[];
}

export interface MatrixRow {
  participant_name: string;
  document_number: string;
  test_type: string;
  submitted_at?: string;
  ip_address?: string;
  scores: { [question_order: number]: number };
  total_average: number;
}
