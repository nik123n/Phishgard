import pandas as pd
import pickle
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
import joblib

# 1. Load the Dataset
print("Loading dataset... this may take a moment.")
# Adjust the CSV column names if your downloaded file is different
# The recommended dataset usually has 'text_combined' and 'label'
try:
    df = pd.read_csv('data/dataset.csv')
    
    # Check if columns are correct (Print first 5 rows to debug)
    print("Dataset Columns:", df.columns)
    
    # We need only 2 columns: The text and the label
    # NOTE: Check your CSV column names! Usually they are "text" and "label" or "Email Text" and "Email Type"
    # If the dataset uses "Safe Email"/"Phishing Email", we map them to 0 and 1
    
    # EXAMPLE MAPPING (Adjust based on your CSV):
    # Let's assume the column with text is 'text_combined' and label is 'label'
    # If your csv has different names, change them here:
    X = df['text_combined'] 
    y = df['label']
    
except Exception as e:
    print(f"Error loading data: {e}")
    exit()

# 2. Split Data (80% for Training, 20% for Testing)
print("Splitting data...")
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

# 3. Create a Pipeline
# - Step 1: TfidfVectorizer (Converts text to numbers)
# - Step 2: LogisticRegression (The math algorithm that draws the line between Safe and Phishing)
print("Training the model... (This is the 'Learning' phase)")
pipeline = Pipeline([
    ('tfidf', TfidfVectorizer(stop_words='english')),
    ('classifier', LogisticRegression())
])

# 4. Train
pipeline.fit(X_train, y_train)

# 5. Test Accuracy
accuracy = pipeline.score(X_test, y_test)
print(f"Model Training Complete! Accuracy: {accuracy * 100:.2f}%")

# 6. Save the Brain (So we can use it in app.py)
print("Saving the model to 'phishing_model.pkl'...")
joblib.dump(pipeline, 'phishing_model.pkl')
print("Done! You can now run app.py")