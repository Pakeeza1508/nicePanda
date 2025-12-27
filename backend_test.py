import requests
import sys
import json
from datetime import datetime
import uuid

class NicePandaAPITester:
    def __init__(self, base_url="https://nicepanda.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.pseudonym = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        print(f"   Method: {method}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            print(f"   Status: {response.status_code}")
            
            success = response.status_code == expected_status
            
            if success:
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    self.log_test(name, True)
                    return True, response_data
                except:
                    self.log_test(name, True, "No JSON response")
                    return True, {}
            else:
                try:
                    error_data = response.json()
                    error_msg = f"Expected {expected_status}, got {response.status_code}. Error: {error_data}"
                except:
                    error_msg = f"Expected {expected_status}, got {response.status_code}. Response: {response.text[:200]}"
                
                self.log_test(name, False, error_msg)
                return False, {}

        except Exception as e:
            error_msg = f"Request failed: {str(e)}"
            self.log_test(name, False, error_msg)
            return False, {}

    def test_user_registration(self):
        """Test user registration"""
        timestamp = datetime.now().strftime('%H%M%S')
        self.pseudonym = f"testpanda_{timestamp}"
        password = "TestPass123!"
        
        success, response = self.run_test(
            "User Registration",
            "POST",
            "/auth/register",
            200,
            data={"pseudonym": self.pseudonym, "password": password}
        )
        
        if success and 'token' in response:
            self.token = response['token']
            self.user_id = response['user_id']
            print(f"   Registered user: {self.pseudonym}")
            print(f"   User ID: {self.user_id}")
            return True
        return False

    def test_user_login(self):
        """Test user login with existing credentials"""
        password = "TestPass123!"
        
        success, response = self.run_test(
            "User Login",
            "POST",
            "/auth/login",
            200,
            data={"pseudonym": self.pseudonym, "password": password}
        )
        
        if success and 'token' in response:
            # Update token from login
            self.token = response['token']
            print(f"   Logged in user: {self.pseudonym}")
            return True
        return False

    def test_duplicate_registration(self):
        """Test duplicate pseudonym registration should fail"""
        password = "TestPass123!"
        
        success, response = self.run_test(
            "Duplicate Registration (Should Fail)",
            "POST",
            "/auth/register",
            400,  # Should fail with 400
            data={"pseudonym": self.pseudonym, "password": password}
        )
        return success

    def test_invalid_login(self):
        """Test login with invalid credentials"""
        success, response = self.run_test(
            "Invalid Login (Should Fail)",
            "POST",
            "/auth/login",
            401,  # Should fail with 401
            data={"pseudonym": "nonexistent", "password": "wrongpass"}
        )
        return success

    def test_get_moods(self):
        """Test getting available moods"""
        success, response = self.run_test(
            "Get Moods",
            "GET",
            "/moods",
            200
        )
        
        if success:
            if 'system_moods' in response and 'custom_moods' in response:
                print(f"   System moods: {len(response['system_moods'])}")
                print(f"   Custom moods: {len(response['custom_moods'])}")
                return True
        return False

    def test_create_custom_mood(self):
        """Test creating a custom mood"""
        timestamp = datetime.now().strftime('%H%M%S')
        custom_mood_data = {
            "name": f"testmood_{timestamp}",
            "bg_color": "#FFE5E5",
            "text_color": "#8B0000",
            "border_color": "#FFB6C1"
        }
        
        success, response = self.run_test(
            "Create Custom Mood",
            "POST",
            "/moods/custom",
            200,
            data=custom_mood_data
        )
        
        if success and 'id' in response:
            print(f"   Created custom mood: {response['name']}")
            return True, response['name']
        return False, None

    def test_create_post(self, mood="joy"):
        """Test creating a post"""
        timestamp = datetime.now().strftime('%H%M%S')
        post_data = {
            "content": f"This is a test post from the forest at {timestamp}. Testing the NicePanda app! 🐼",
            "mood": mood
        }
        
        success, response = self.run_test(
            "Create Post",
            "POST",
            "/posts",
            200,
            data=post_data
        )
        
        if success and 'id' in response:
            print(f"   Created post ID: {response['id']}")
            print(f"   Post mood: {response['mood']}")
            return True, response['id']
        return False, None

    def test_create_long_post(self):
        """Test creating a post that exceeds 500 characters (should fail)"""
        long_content = "A" * 501  # 501 characters
        post_data = {
            "content": long_content,
            "mood": "neutral"
        }
        
        success, response = self.run_test(
            "Create Long Post (Should Fail)",
            "POST",
            "/posts",
            400,  # Should fail with 400
            data=post_data
        )
        return success

    def test_get_posts(self):
        """Test getting all posts"""
        success, response = self.run_test(
            "Get Posts",
            "GET",
            "/posts",
            200
        )
        
        if success and isinstance(response, list):
            print(f"   Retrieved {len(response)} posts")
            return True, response
        return False, []

    def test_pawprint_post(self, post_id):
        """Test pawprinting a post"""
        success, response = self.run_test(
            "Pawprint Post",
            "POST",
            f"/posts/{post_id}/pawprint",
            200
        )
        
        if success:
            print(f"   Pawprinted: {response.get('pawprinted', False)}")
            print(f"   Pawprints count: {response.get('pawprints', 0)}")
            return True, response
        return False, {}

    def test_hug_post(self, post_id):
        """Test hugging a post"""
        success, response = self.run_test(
            "Hug Post",
            "POST",
            f"/posts/{post_id}/hug",
            200
        )
        
        if success:
            print(f"   Hugged: {response.get('hugged', False)}")
            print(f"   Hugs count: {response.get('hugs', 0)}")
            return True, response
        return False, {}

    def test_toggle_reactions(self, post_id):
        """Test toggling reactions (pawprint and hug)"""
        print("\n🔄 Testing reaction toggles...")
        
        # First pawprint
        success1, resp1 = self.test_pawprint_post(post_id)
        if not success1:
            return False
            
        # Second pawprint (should toggle off)
        success2, resp2 = self.run_test(
            "Toggle Pawprint Off",
            "POST",
            f"/posts/{post_id}/pawprint",
            200
        )
        
        # First hug
        success3, resp3 = self.test_hug_post(post_id)
        if not success3:
            return False
            
        # Second hug (should toggle off)
        success4, resp4 = self.run_test(
            "Toggle Hug Off",
            "POST",
            f"/posts/{post_id}/hug",
            200
        )
        
        return success1 and success2 and success3 and success4

    def test_get_profile(self):
        """Test getting user profile"""
        success, response = self.run_test(
            "Get Profile",
            "GET",
            "/profile/me",
            200
        )
        
        if success:
            if 'user' in response and 'posts' in response and 'mood_stats' in response:
                print(f"   User: {response['user']['pseudonym']}")
                print(f"   Total posts: {response['total_posts']}")
                print(f"   Mood stats: {len(response['mood_stats'])} different moods")
                return True, response
        return False, {}

    def test_unauthorized_access(self):
        """Test accessing protected endpoints without token"""
        # Temporarily remove token
        original_token = self.token
        self.token = None
        
        success, response = self.run_test(
            "Unauthorized Access (Should Fail)",
            "GET",
            "/profile/me",
            401  # Should fail with 401
        )
        
        # Restore token
        self.token = original_token
        return success

    def run_all_tests(self):
        """Run comprehensive API tests"""
        print("🚀 Starting NicePanda API Tests")
        print("=" * 50)
        
        # Authentication Tests
        print("\n📝 AUTHENTICATION TESTS")
        if not self.test_user_registration():
            print("❌ Registration failed - stopping tests")
            return False
            
        if not self.test_user_login():
            print("❌ Login failed - stopping tests")
            return False
            
        self.test_duplicate_registration()
        self.test_invalid_login()
        self.test_unauthorized_access()
        
        # Mood Tests
        print("\n🎨 MOOD TESTS")
        if not self.test_get_moods():
            print("❌ Get moods failed")
            
        custom_mood_success, custom_mood_name = self.test_create_custom_mood()
        
        # Post Tests
        print("\n📝 POST TESTS")
        post_success, post_id = self.test_create_post()
        if not post_success:
            print("❌ Post creation failed - skipping reaction tests")
            return False
            
        # Test with custom mood if created
        if custom_mood_success and custom_mood_name:
            self.test_create_post(custom_mood_name)
            
        self.test_create_long_post()
        
        posts_success, posts = self.test_get_posts()
        
        # Reaction Tests
        print("\n❤️ REACTION TESTS")
        if post_id:
            self.test_toggle_reactions(post_id)
        
        # Profile Tests
        print("\n👤 PROFILE TESTS")
        self.test_get_profile()
        
        # Print Summary
        print("\n" + "=" * 50)
        print("📊 TEST SUMMARY")
        print(f"Tests Run: {self.tests_run}")
        print(f"Tests Passed: {self.tests_passed}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests failed")
            return False

def main():
    """Main test runner"""
    tester = NicePandaAPITester()
    
    try:
        success = tester.run_all_tests()
        return 0 if success else 1
    except KeyboardInterrupt:
        print("\n⏹️  Tests interrupted by user")
        return 1
    except Exception as e:
        print(f"\n💥 Unexpected error: {str(e)}")
        return 1

if __name__ == "__main__":
    sys.exit(main())