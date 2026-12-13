import csv
from fastapi.testclient import TestClient
from index import app

client=TestClient(app)
with open("holdout.csv") as source:
    records=list(csv.DictReader(source))
assert len(records)==1000
for start in range(0,1000,100):
    batch=records[start:start+100]
    inputs=[dict(id=r["id"],channel=r["channel"],hours=float(r["hours"]),visits=int(r["visits"]),
                 demo=int(r["demo"]),amount=int(r["amount"])) for r in batch]
    result=client.post("/api/score",json=inputs)
    assert result.status_code==200 and len(result.json())==len(inputs)
    for row,actual in zip(batch,result.json()):
        assert abs(float(row["probability"])-actual["p"])<1e-10
        assert len(actual['reasons'])==3
for bad in [[],[{}],[inputs[0]|dict(hours=-1)],[inputs[0]|dict(won=1)],inputs*3]:
    assert client.post('/api/score',json=bad).status_code==422
print('1000 model comparisons and 5 rejection tests passed')
