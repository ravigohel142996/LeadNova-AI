import json
import math
from pathlib import Path
from typing import Literal
from fastapi import FastAPI, Body
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, ConfigDict, Field
from features import vector

root = Path(__file__).resolve().parent
model = json.loads((root/'model.json').read_text())
app = FastAPI(title="LeadNova AI")

class Lead(BaseModel):
    model_config = ConfigDict(extra="forbid",allow_inf_nan=False,strict=True)
    id: str = Field(pattern=r'^[A-Za-z0-9_-]{1,24}$')
    channel: Literal["Search","Social","Referral","Email"]
    hours: float = Field(ge=0,le=72)
    visits: int = Field(ge=1,le=9)
    demo: int = Field(ge=0,le=1)
    amount: int = Field(ge=1,le=10000000)

def predict(row):
    values = vector(row)
    weights = model["weights"]
    impact = [(x-mean)*w for x,mean,w in zip(values,model["means"],weights)]
    logit = model["intercept"] + sum(x*w for x,w in zip(values,weights))
    p = 1/(1+math.exp(-logit))
    signals = [(f"{row['hours']:g} h to reply",impact[0]),
               (f"{row['visits']} visits",impact[1]),
               ("Demo requested" if row['demo'] else "No demo request",impact[2]),
               (row['channel'],sum(impact[3:]))]
    reasons = sorted(signals,key=lambda item:-abs(item[1]))[:3]
    return dict(**row,p=p,reasons=reasons)

@app.post('/api/score')
def score(rows:list[Lead]=Body(min_length=1,max_length=250)):
    return [predict(r.model_dump()) for r in rows]

@app.get('/api/metrics')
def metrics():
    return model['metrics']

if (root/'public').is_dir():
    app.mount('/',StaticFiles(directory=root/'public',html=True),name='site')
