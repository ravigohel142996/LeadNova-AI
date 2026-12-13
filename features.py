import math

channels = ['Search','Social','Referral','Email']

def vector(row):
    return [math.log1p(row['hours']), row['visits'], row['demo'],
            *[int(row['channel']==name) for name in channels]]
