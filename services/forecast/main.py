from fastapi import FastAPI
from pydantic import BaseModel, Field
from typing import List

app = FastAPI(title="Demand Forecast Service", version="1.0.0")

class ForecastRequest(BaseModel):
    daily_sales: List[float] = Field(min_length=3)
    periods: int = Field(default=7, ge=1, le=30)

@app.get('/health')
def health():
    return {"status": "healthy"}

def weighted_average(values: List[float]) -> float:
    tail = values[-7:]
    weights = list(range(1, len(tail) + 1))
    return sum(v*w for v,w in zip(tail,weights)) / sum(weights)

@app.post('/forecast')
def forecast(req: ForecastRequest):
    values = [max(0.0, float(v)) for v in req.daily_sales]
    base = weighted_average(values)
    recent = values[-7:]
    previous = values[-14:-7] if len(values) >= 14 else values[:max(1, len(values)-7)]
    recent_avg = sum(recent)/len(recent)
    previous_avg = sum(previous)/len(previous) if previous else recent_avg
    raw_trend = (recent_avg - previous_avg) / max(1.0, previous_avg)
    trend = max(-0.15, min(0.15, raw_trend))
    forecasts=[]
    for i in range(req.periods):
        value = max(0.0, base * (1 + trend * ((i+1)/req.periods)))
        forecasts.append(round(value, 2))
    return {
        "method": "weighted-moving-average-with-trend",
        "values": forecasts,
        "daily_average": round(sum(forecasts)/len(forecasts), 2),
        "total_expected": round(sum(forecasts), 2),
        "trend": round(trend, 4)
    }
