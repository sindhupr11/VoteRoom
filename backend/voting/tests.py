from rest_framework.test import APITestCase

from .models import CODE_ALPHABET, Option, Room


class VotingApiTests(APITestCase):
    def setUp(self):
        res = self.client.post('/api/rooms/', {'name': ' Team lunch '}, format='json')
        self.assertEqual(res.status_code, 201)
        self.code = res.data['code']
        self.host = {'HTTP_X_HOST_TOKEN': res.data['host_token']}

    def add_question(self, options=('Pizza', 'Tacos'), **headers):
        return self.client.post(
            f'/api/rooms/{self.code}/questions/',
            {'text': 'Lunch?', 'options': list(options)},
            format='json',
            **(headers or self.host),
        )

    def room(self, voter=None, **headers):
        url = f'/api/rooms/{self.code}/' + (f'?voter={voter}' if voter else '')
        return self.client.get(url, **headers).data

    def vote(self, option_id, voter='voter-aaaa'):
        return self.client.post('/api/votes/', {'option': option_id, 'voter_id': voter}, format='json')

    def test_room_code_and_name(self):
        self.assertEqual(len(self.code), 6)
        self.assertTrue(set(self.code) <= set(CODE_ALPHABET))
        self.assertEqual(Room.objects.get().name, 'Team lunch')
        # Lookup is case-insensitive and the host token is never exposed.
        data = self.client.get(f'/api/rooms/{self.code.lower()}/').data
        self.assertEqual(data['code'], self.code)
        self.assertNotIn('host_token', data)
        self.assertFalse(data['is_host'])

    def test_only_host_can_manage(self):
        self.assertEqual(self.add_question(HTTP_X_HOST_TOKEN='wrong').status_code, 403)
        qid = self.add_question().data['id']
        for action in ('open', 'close', 'reset'):
            self.assertEqual(self.client.post(f'/api/questions/{qid}/{action}/').status_code, 403)
        self.assertEqual(self.client.delete(f'/api/questions/{qid}/').status_code, 403)
        self.assertEqual(self.client.delete(f'/api/rooms/{self.code}/').status_code, 403)
        self.assertTrue(self.room(**self.host)['is_host'])

    def test_voting_flow(self):
        q = self.add_question().data
        qid, pizza = q['id'], q['options'][0]['id']

        # Drafts are hidden from voters and can't be voted on.
        self.assertEqual(self.room()['questions'], [])
        self.assertEqual(self.vote(pizza).status_code, 400)

        self.client.post(f'/api/questions/{qid}/open/', **self.host)
        before = self.room(voter='voter-aaaa')['questions'][0]
        self.assertEqual(before['status'], 'live')
        self.assertFalse(before['results_visible'])
        self.assertIsNone(before['options'][0]['votes_count'])

        self.assertEqual(self.vote(pizza).status_code, 201)
        self.assertEqual(self.vote(pizza).status_code, 409)  # same voter again
        self.assertEqual(self.vote(pizza, voter='voter-bbbb').status_code, 201)
        self.assertEqual(Option.objects.get(pk=pizza).votes_count, 2)

        after = self.room(voter='voter-aaaa')['questions'][0]
        self.assertEqual(after['my_vote'], pizza)
        self.assertTrue(after['results_visible'])
        self.assertEqual(after['total_votes'], 2)

        self.client.post(f'/api/questions/{qid}/close/', **self.host)
        closed = self.room()['questions'][0]
        self.assertEqual(closed['status'], 'closed')
        self.assertTrue(closed['results_visible'])
        self.assertEqual(self.vote(pizza, voter='voter-cccc').status_code, 400)

        self.client.post(f'/api/questions/{qid}/reset/', **self.host)
        self.assertEqual(self.room(**self.host)['questions'][0]['total_votes'], 0)

    def test_question_validation(self):
        self.assertEqual(self.add_question(options=('Only one', ' ')).status_code, 400)
        self.assertEqual(self.add_question(options=('Same', 'same')).status_code, 400)
        self.assertEqual(self.add_question(options=[str(i) for i in range(11)]).status_code, 400)

    def test_rename_and_delete_room(self):
        res = self.client.patch(f'/api/rooms/{self.code}/', {'name': 'Dinner'}, format='json', **self.host)
        self.assertEqual(res.data['name'], 'Dinner')
        self.assertEqual(self.client.delete(f'/api/rooms/{self.code}/', **self.host).status_code, 204)
        self.assertEqual(self.client.get(f'/api/rooms/{self.code}/').status_code, 404)

    def test_open_and_close_all(self):
        self.add_question()
        self.add_question(options=('Red', 'Blue'))
        url = f'/api/rooms/{self.code}/questions/'

        self.assertEqual(self.client.post(url + 'open-all/').status_code, 403)

        res = self.client.post(url + 'open-all/', **self.host)
        self.assertEqual(res.status_code, 200)
        self.assertEqual([q['status'] for q in res.data['questions']], ['live', 'live'])
        # Voters now see both questions.
        self.assertEqual(len(self.room()['questions']), 2)

        res = self.client.post(url + 'close-all/', **self.host)
        self.assertEqual([q['status'] for q in res.data['questions']], ['closed', 'closed'])

        # Reopening keeps the original opened_at.
        first_opened = res.data['questions'][0]['opened_at']
        res = self.client.post(url + 'open-all/', **self.host)
        self.assertEqual(res.data['questions'][0]['opened_at'], first_opened)

    def test_unknown_room(self):
        self.assertEqual(self.client.get('/api/rooms/ZZZZZZ/').status_code, 404)
