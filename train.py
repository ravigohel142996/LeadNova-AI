"""Run offline to regenerate all data and exported model coefficients."""
import csv
import json
import math
import random
from pathlib import Path
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, precision_score, recall_score, roc_auc_score, confusion_matrix
from sklearn.model_selection import train_test_split
from features import vector, channels

rng = random.Random(76)
rows = []
for i in range(5000):
    channel = rng.choices(channels, weights=[35,25,15,25])[0]
    hours = min(72, round(rng.lognormvariate(1.9,1),1))
    visits = rng.randint(1,9)
    demo = int(rng.random() < visits/14)
    amount = rng.choice([5000,12000,18000,25000,40000])
    signal = dict(zip(channels,[.2,-.35,.85,-.1]))[channel]
    logit = -1.1 + signal + .24*visits + 1.35*demo - .66*math.log1p(hours) + rng.gauss(0,.65)
    won = int(rng.random() < 1/(1+math.exp(-logit)))
    rows.append(dict(id=f"LN-{i+1:04}",channel=channel,hours=hours,visits=visits,demo=demo,amount=amount,won=won))

def save(name, records):
    with open(name,'w',newline='') as stream:
        writer = csv.DictWriter(stream,fieldnames=records[0])
        writer.writeheader()
        writer.writerows(records)

save("history.csv",rows)
train,test = train_test_split(rows,random_state=17,stratify=[r['won'] for r in rows],test_size=.2)
x = [vector(r) for r in train]
model = LogisticRegression(max_iter=500).fit(x,[r['won'] for r in train])
prob = model.predict_proba([vector(r) for r in test])[:,1]
truth = [r['won'] for r in test]
pred = prob >= .5
metrics = dict(accuracy=accuracy_score(truth,pred),precision=precision_score(truth,pred),
               recall=recall_score(truth,pred),auc=roc_auc_score(truth,prob),
               confusion=confusion_matrix(truth,pred).tolist())
save('holdout.csv',[dict(r,probability=p) for r,p in zip(test,prob)])
params = dict(weights=model.coef_[0].tolist(),intercept=float(model.intercept_[0]),
              means=[sum(col)/len(col) for col in zip(*x)],metrics=metrics)
Path('model.json').write_text(json.dumps(params,indent=2))
sample=[{k:v for k,v in row.items() if k!='won'} for row in test[:60]]
save('public/sample.csv',sample)
print(metrics)
