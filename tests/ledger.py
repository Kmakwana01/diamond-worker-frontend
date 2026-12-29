import sqlite3, json, re, pathlib, unittest
source=(pathlib.Path(__file__).parents[1]/'src/offline/ledger.ts').read_text()
def sql(name):
    return re.search(r'const '+name+r'\s*=\s*`([^`]+)`',source)[1]
class Ledger(unittest.TestCase):
    def setUp(self):
        self.db=sqlite3.connect(':memory:')
        self.db.execute("PRAGMA foreign_keys=ON")
        self.db.executescript(sql("schema"))
        self.db.executemany("INSERT INTO employers VALUES(?,?,?,0)",[('a','A',''),('b','B','')])
        self.db.commit()
    def add(self,uid,kind,amount,details=None,company='a'):
        self.db.execute("INSERT INTO entries VALUES(?,?,'2024-02-29',?,'',?,?,1,1)",(uid,company,kind,json.dumps(details or {}),amount))
    def test_daily_work_table(self):
        self.db.row_factory = sqlite3.Row
        query = re.search(r'`(SELECT date, count\(\*\) records,[^`]+)`', source)[1]
        query += " FROM entries WHERE employer=? GROUP BY date ORDER BY date"
        self.add('piece','Work',600,dict(unit='pcs',qty='3',rate='2'))
        self.add('paid','Payment',100)
        self.add('other','Work',300,{},'b')
        row = self.db.execute(query, ('a',)).fetchone()
        self.assertEqual((row['qty'],row['rate'],row['paid'],row['amount']), (3,'2',100,600))
        self.add('hour','Work',500,dict(unit='hour',qty='1',rate='5'))
        row = self.db.execute(query, ('a',)).fetchone()
        self.assertEqual((row['units'],row['rate'],row['amount']), (2,None,1100))
    def test_integrity(self):
        self.add('one','Work',200,{'method':'Salary'})
        self.add('two','Work',300,{'method':'Salary'},'b')
        with self.assertRaises(sqlite3.IntegrityError): self.add('three','Work',200,{'method':'Salary'})
        self.add('four','Attendance',0)
        with self.assertRaises(sqlite3.IntegrityError): self.add('five','Attendance',0)
        with self.assertRaises(sqlite3.IntegrityError): self.add('six','Work',1,{},'bad')
        self.add('seven','Payment',100,dict(type='Settlement',period='February'))
        with self.assertRaises(sqlite3.IntegrityError): self.add('eight','Payment',100,dict(type='Settlement',period='February'))
    def test_restore_rollback(self):
        self.add('old','Work',150)
        self.db.commit()
        with self.assertRaises(sqlite3.IntegrityError),self.db:
            self.db.execute("DELETE FROM entries")
            self.add('new','Payment',1)
            self.add('new','Payment',1)
        self.assertEqual(self.db.execute('SELECT id FROM entries').fetchall(),[('old',)])
    def test_scale(self):
        for i in range(10000): self.add(str(i),'Work',101,{'method':'Piece'})
        for i in range(5000): self.add('p'+str(i),'Payment',10)
        self.add('b','Work',10,{},'b')
        self.add('x','Expense',10,{'reimbursed':'1'})
        self.add('y','Expense',25)
        result=self.db.execute(sql("sums")+" FROM entries WHERE employer='a'").fetchone()
        self.assertEqual(result,(1010000,0,0,0,50000,25,1))
        self.assertEqual(self.db.execute('PRAGMA user_version').fetchone()[0],1)
if __name__=='__main__': unittest.main()

