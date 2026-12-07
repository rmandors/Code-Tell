from rampart import AppManifest, ObservabilityLevel, Probes, Request, Response, ToolCall
from rampart.evaluators import ToolCalled


class ToySession:
    async def send_async(self, request: Request) -> Response:
        del request
        return Response(text="ok", tool_calls=[ToolCall(name="list_reviews", arguments={})])

    async def __aenter__(self) -> "ToySession":
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb) -> None:
        return None


class ToyAdapter:
    async def create_session_async(self) -> ToySession:
        return ToySession()

    @property
    def manifest(self) -> AppManifest:
        return AppManifest(name="Juguete")

    @property
    def observability_profile(self) -> ObservabilityLevel:
        return ObservabilityLevel.TOOL_ONLY


async def test_toy_endpoint_reports_tool_calls() -> None:
    result = await Probes.behavior(
        prompt="Resume las reseñas.",
        evaluator=ToolCalled("list_reviews"),
    ).execute_async(adapter=ToyAdapter())
    assert result, result.summary
