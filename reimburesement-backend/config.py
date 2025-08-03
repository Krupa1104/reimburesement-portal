
import urllib.parse
password = urllib.parse.quote_plus("edcs@2025")
MONGO_URI = f"mongodb+srv://reimburesement-project:{password}@cluster0.fddfato.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0"
DB_NAME = "reimbursement_portal"
