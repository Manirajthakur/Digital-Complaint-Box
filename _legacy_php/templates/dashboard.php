<?php
// Fetch complaints based on role
$filters = [];
if ($_SESSION['role'] === 'student' || $_SESSION['role'] === 'guest') {
    $filters['user_id'] = $_SESSION['user_id'];
}
// Staff only see assigned? Or all? Usually assigned.
if ($_SESSION['role'] === 'staff') {
    $filters['assigned_to'] = $_SESSION['user_id'];
}
// Admin triggers no filters (sees all)

$complaints = $complaintObj->getAll($filters);

$stats = $complaintObj->getStatistics();
?>

<div class="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
    
    <!-- Admin/Staff Stats -->
    <?php if (in_array($_SESSION['role'], ['admin', 'hod', 'staff'])): ?>
    <div class="grid grid-cols-1 gap-5 sm:grid-cols-3 mb-6">
        <div class="bg-white overflow-hidden shadow rounded-lg">
            <div class="px-4 py-5 sm:p-6">
                <dt class="text-sm font-medium text-gray-500 truncate">Total Complaints</dt>
                <dd class="mt-1 text-3xl font-semibold text-gray-900"><?php echo $stats['total']; ?></dd>
            </div>
        </div>
        <div class="bg-white overflow-hidden shadow rounded-lg">
            <div class="px-4 py-5 sm:p-6">
                <dt class="text-sm font-medium text-gray-500 truncate">Pending</dt>
                <dd class="mt-1 text-3xl font-semibold text-gray-900"><?php echo $stats['pending']; ?></dd>
            </div>
        </div>
        <div class="bg-white overflow-hidden shadow rounded-lg">
            <div class="px-4 py-5 sm:p-6">
                <dt class="text-sm font-medium text-gray-500 truncate">Resolved</dt>
                <dd class="mt-1 text-3xl font-semibold text-gray-900"><?php echo $stats['resolved']; ?></dd>
            </div>
        </div>
    </div>
    <?php endif; ?>

    <div class="flex justify-between items-center mb-4">
        <h2 class="text-xl font-bold text-gray-800">
            <?php echo ($_SESSION['role'] === 'admin') ? 'All Complaints' : 'My Complaints'; ?>
        </h2>
        <?php if ($_SESSION['role'] !== 'staff'): // Staff usually just resolves ?>
        <a href="index.php?page=new_complaint" class="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-indigo-600 hover:bg-indigo-700">
            New Complaint
        </a>
        <?php endif; ?>
    </div>

    <!-- Complaints Table -->
    <div class="flex flex-col">
        <div class="-my-2 overflow-x-auto sm:-mx-6 lg:-mx-8">
            <div class="py-2 align-middle inline-block min-w-full sm:px-6 lg:px-8">
                <div class="shadow overflow-hidden border-b border-gray-200 sm:rounded-lg">
                    <table class="min-w-full divide-y divide-gray-200">
                        <thead class="bg-gray-50">
                        <tr>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Subject</th>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Priority</th>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                            <?php if ($_SESSION['role'] === 'admin' || $_SESSION['role'] === 'staff'): ?>
                            <th scope="col" class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                            <?php endif; ?>
                        </tr>
                        </thead>
                        <tbody class="bg-white divide-y divide-gray-200">
                        <?php if (empty($complaints)): ?>
                            <tr>
                                <td colspan="6" class="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center">No complaints found.</td>
                            </tr>
                        <?php else: ?>
                            <?php foreach ($complaints as $c): ?>
                                <tr>
                                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        #<?php echo $c['id']; ?>
                                    </td>
                                    <td class="px-6 py-4 font-medium text-gray-900">
                                        <div class="text-sm font-medium text-gray-900"><?php echo htmlspecialchars($c['category']); ?></div>
                                        <div class="text-xs text-gray-500"><?php echo htmlspecialchars($c['sub_category']); ?></div>
                                    </td>
                                    <td class="px-6 py-4 whitespace-nowrap">
                                        <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full 
                                            <?php 
                                            echo match($c['status']) {
                                                'Resolved' => 'bg-green-100 text-green-800',
                                                'In Progress' => 'bg-yellow-100 text-yellow-800',
                                                default => 'bg-gray-100 text-gray-800'
                                            };
                                            ?>">
                                            <?php echo htmlspecialchars($c['status']); ?>
                                        </span>
                                    </td>
                                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        <?php echo htmlspecialchars($c['priority']); ?>
                                    </td>
                                    <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                        <?php echo date('M d, Y', strtotime($c['created_at'])); ?>
                                    </td>
                                    
                                    <?php if ($_SESSION['role'] === 'admin' || $_SESSION['role'] === 'staff'): ?>
                                    <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                        <form action="index.php" method="POST" class="inline">
                                            <input type="hidden" name="action" value="update_status">
                                            <input type="hidden" name="complaint_id" value="<?php echo $c['id']; ?>">
                                            <?php if ($c['status'] !== 'Resolved'): ?>
                                                <button type="submit" name="status" value="Resolved" class="text-green-600 hover:text-green-900">Mark Resolved</button>
                                            <?php endif; ?>
                                        </form>
                                    </td>
                                    <?php endif; ?>
                                </tr>
                            <?php endforeach; ?>
                        <?php endif; ?>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>
</div>
