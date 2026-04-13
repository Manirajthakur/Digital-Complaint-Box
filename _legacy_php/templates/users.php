<?php
$users = $userObj->getAllUsers();
?>
<div class="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
    <div class="mb-8 bg-white shadow sm:rounded-lg p-6">
        <h3 class="text-lg font-medium leading-6 text-gray-900 mb-4">Bulk Student Upload</h3>
        <form action="index.php" method="POST" enctype="multipart/form-data" class="flex items-end space-x-4">
            <input type="hidden" name="action" value="bulk_upload">
            <div class="w-full">
                <label class="block text-sm font-medium text-gray-700">Upload CSV (roll_no,name,email,department,year,role)</label>
                <input type="file" name="csv_file" accept=".csv" class="mt-1 block w-full text-sm text-gray-500
                  file:mr-4 file:py-2 file:px-4
                  file:rounded-full file:border-0
                  file:text-sm file:font-semibold
                  file:bg-indigo-50 file:text-indigo-700
                  hover:file:bg-indigo-100
                " required>
            </div>
            <button type="submit" class="inline-flex justify-center py-2 px-4 border border-transparent shadow-sm text-sm font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500">
                Upload
            </button>
        </form>
        <p class="mt-2 text-xs text-gray-500">Default password for bulk users is 'pccoe123'.</p>
        <div class="mt-2 text-xs text-gray-500">
            <a href="#" onclick="alert('Format:\nroll_no,name,email,department,year,role\n21CS101,Rahul Sharma,rahul@example.com,CSE,3,student')" class="text-indigo-600 hover:text-indigo-900">View CSV Format</a>
        </div>
    </div>

    <h2 class="text-xl font-bold text-gray-800 mb-4">Manage Users</h2>
    <div class="flex flex-col">
        <div class="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
            <div class="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
                <div class="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg">
                    <table class="min-w-full divide-y divide-gray-200">
                        <thead class="bg-gray-50">
                        <tr>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name/Email</th>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dept/Year</th>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                        </tr>
                        </thead>
                        <tbody class="bg-white divide-y divide-gray-200">
                        <?php foreach ($users as $u): ?>
                            <tr>
                                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    <?php echo htmlspecialchars($u['roll_no'] ? $u['roll_no'] : $u['id']); ?>
                                </td>
                                <td class="px-6 py-4 whitespace-nowrap">
                                    <div class="text-sm font-medium text-gray-900"><?php echo htmlspecialchars($u['name']); ?></div>
                                    <div class="text-sm text-gray-500"><?php echo htmlspecialchars($u['email']); ?></div>
                                </td>
                                <td class="px-6 py-4 whitespace-nowrap">
                                    <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                                        <?php echo htmlspecialchars($u['role']); ?>
                                    </span>
                                </td>
                                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                    <?php echo htmlspecialchars($u['department']); ?> <?php echo $u['year'] ? '- Year '.$u['year'] : ''; ?>
                                </td>
                                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                    <form action="index.php" method="POST" class="inline-flex items-center space-x-2">
                                        <input type="hidden" name="action" value="change_role">
                                        <input type="hidden" name="user_id" value="<?php echo $u['id']; ?>">
                                        <select name="role" class="text-xs border-gray-300 rounded-md shadow-sm focus:border-indigo-300 focus:ring focus:ring-indigo-200 focus:ring-opacity-50">
                                            <option value="guest" <?php if($u['role']=='guest') echo 'selected'; ?>>Guest</option>
                                            <option value="student" <?php if($u['role']=='student') echo 'selected'; ?>>Student</option>
                                            <option value="staff" <?php if($u['role']=='staff') echo 'selected'; ?>>Staff</option>
                                            <option value="hod" <?php if($u['role']=='hod') echo 'selected'; ?>>HOD</option>
                                            <option value="admin" <?php if($u['role']=='admin') echo 'selected'; ?>>Admin</option>
                                        </select>
                                        <button type="submit" class="text-indigo-600 hover:text-indigo-900 text-xs">Update</button>
                                    </form>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
</div>
