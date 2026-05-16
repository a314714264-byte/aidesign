from pydantic import BaseModel, Field, model_validator, field_validator
from typing import Optional, Any, Literal


class FormFieldSchema(BaseModel):
    node_id: str = Field(max_length=50)
    field: str = Field(max_length=100)
    type: str = Field(max_length=30)
    label: str = Field(max_length=200)
    default: Any = None
    options: Optional[list] = None
    min: Optional[float] = None
    max: Optional[float] = None
    step: Optional[float] = None
    required: bool = False
    group: str = Field(default="basic", max_length=20)
    visible: bool = True


class WorkflowParseRequest(BaseModel):
    workflow_json: dict

    @model_validator(mode="after")
    def validate_workflow_json_size(self):
        import json
        serialized = json.dumps(self.workflow_json, default=str)
        if len(serialized) > 500000:
            raise ValueError("工作流 JSON 过大，最大允许 500KB")
        return self


class WorkflowParseResponse(BaseModel):
    form_schema: list[FormFieldSchema]
    workflow_json: dict


class WorkflowCreateRequest(BaseModel):
    name: str = Field(max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    workflow_json: dict
    form_schema: Optional[list[FormFieldSchema]] = None

    @model_validator(mode="after")
    def validate_workflow_json_size(self):
        import json
        serialized = json.dumps(self.workflow_json, default=str)
        if len(serialized) > 500000:
            raise ValueError("工作流 JSON 过大，最大允许 500KB")
        return self


class WorkflowUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=2000)
    is_public: Optional[bool] = None


class WorkflowRunRequest(BaseModel):
    input_data: dict

    @model_validator(mode="after")
    def validate_input_data_size(self):
        import json
        serialized = json.dumps(self.input_data, default=str)
        if len(serialized) > 100000:
            raise ValueError("输入数据过大，最大允许 100KB")
        return self


class WorkflowRunResponse(BaseModel):
    id: str
    template_id: str
    user_id: str
    input_data: Optional[Any] = None
    status: str
    prompt_id: Optional[str] = None
    result_data: Optional[Any] = None
    credits_consumed: int
    error_message: Optional[str] = None
    started_at: Optional[str] = None
    completed_at: Optional[str] = None
    created_at: Optional[str] = None


class WorkflowResponse(BaseModel):
    id: str
    user_id: str
    name: str
    description: Optional[str] = None
    cover_image: Optional[str] = None
    workflow_json: Optional[Any] = None
    form_schema: Optional[list[FormFieldSchema]] = None
    input_nodes: Optional[Any] = None
    output_nodes: Optional[Any] = None
    is_public: bool = False
    status: str = "draft"
    run_count: int = 0
    credits_per_run: int = 1
    created_at: Optional[str] = None
    updated_at: Optional[str] = None


class WorkflowStatusUpdate(BaseModel):
    status: Literal["approved", "rejected", "pending", "draft"]


class GrantWorkflowRequest(BaseModel):
    user_id: str = Field(..., pattern=r'^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$')


class WorkflowPricingUpdate(BaseModel):
    credits_per_run: int


class SystemConfigUpdate(BaseModel):
    value: str
