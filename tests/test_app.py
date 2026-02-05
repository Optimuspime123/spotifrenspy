import unittest
import json
from app import app

class AppTestCase(unittest.TestCase):
    def setUp(self):
        self.app = app.test_client()
        self.app.testing = True

    def test_index_route(self):
        response = self.app.get('/')
        self.assertEqual(response.status_code, 200)
        self.assertIn(b'Spotify Friend Activity', response.data)

    def test_api_activity_no_cookie(self):
        response = self.app.post('/api/activity', json={})
        self.assertEqual(response.status_code, 400)
        data = json.loads(response.data)
        self.assertEqual(data['error'], 'sp_dc_cookie not provided.')

if __name__ == '__main__':
    unittest.main()
